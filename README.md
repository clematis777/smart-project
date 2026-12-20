# Mini-projet : Surveillance d'une salle intelligente

DHT22 → ESP32 → Wi-Fi → HTTP POST / JSON → tunnel Cloudflare → serveur Node.js

## 1. Serveur Node.js

```bash
mkdir atelier61-serveur && cd atelier61-serveur
npm init -y
npm install express
# placer server.js dans ce dossier
node server.js
```

Test local : http://localhost:3000 (page d'affichage), http://localhost:3000/api/mesures (dernière mesure), http://localhost:3000/api/historique.

## 2. Tunnel Cloudflare (à la place de ngrok)

Dans un second terminal (le serveur doit tourner) :

```bash
cloudflared tunnel --url http://localhost:3000
```

Récupérer l'adresse affichée, de la forme `https://xxxx-xxxx.trycloudflare.com`.
Elle change à chaque lancement : il faut alors la remettre dans `sketch.ino`.

Dans `sketch.ino` :

```cpp
const char* serverURL = "https://xxxx-xxxx.trycloudflare.com/api/mesures";
```

## 3. Wokwi

1. Créer un projet ESP32, copier `sketch.ino`, `libraries.txt` et `diagram.json`.
2. Connexions : DHT22 VCC → 3V3, GND → GND, SDA → GPIO 15.
3. Démarrer la simulation, ouvrir le moniteur série.

## 4. Test

- Moniteur série : JSON envoyé, `Code HTTP : 200`, réponse du serveur.
- Terminal serveur : « Nouvelle mesure » (ou « ALERTE » si > 30 °C).
- Navigateur : page `/` avec la dernière mesure et l'historique (alerte en rouge).
- Pour tester l'alerte : dans Wokwi, cliquer sur le DHT22 et régler la température à plus de 30 °C.
- Pour tester le rejet (400) :
  `curl -X POST https://xxxx.trycloudflare.com/api/mesures -H "Content-Type: application/json" -d '{"temperature":150,"humidite":50}'`

## 5. Explication : HTTP POST et JSON

**JSON** (JavaScript Object Notation) est un format texte léger qui représente des données sous forme de paires clé/valeur, lisible par l'humain et par toutes les plateformes. L'ESP32 construit un objet avec ArduinoJson (`serializeJson`) et le serveur le transforme en objet JavaScript grâce à `express.json()`.

**HTTP POST** est une méthode du protocole HTTP qui sert à envoyer des données au serveur dans le corps (body) de la requête. Le client (ESP32) précise le format avec l'en-tête `Content-Type: application/json`, puis envoie la requête à la route `/api/mesures`. Le serveur vérifie les données, les enregistre, puis répond avec un code d'état (200 = succès, 400 = données invalides) et un JSON de réponse.

Ici, l'ESP32 est en HTTPS via le tunnel Cloudflare (`setInsecure()` désactive la vérification du certificat : acceptable en TP, à remplacer par `setCACert()` en production).

## 6. Personnalisation réalisée

- JSON enrichi : `identifiant`, `salle`, `unite_temperature`, `capteur`.
- Validation serveur : types, température (-40 à 100 °C), humidité (0 à 100 %) → HTTP 400 sinon.
- Alerte si température > 30 °C (champ `alerte`, log serveur, message série, mise en rouge dans la page).
- Historique des 50 dernières mesures et page web à rafraîchissement automatique.
- Envoi toutes les 10 secondes, reconnexion Wi-Fi automatique.
