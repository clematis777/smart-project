# Smart Waste Management

Projet IoT : suivi du remplissage de poubelles par zone avec un ESP32. Sujet 13, équipe B.

## Fonctionnalités

- 6 poubelles dans 3 zones : 1 poubelle réelle (mesurée par un capteur à ultrasons) et 5 poubelles virtuelles (niveau simulé)
- Alertes de collecte quand une poubelle atteint le seuil rouge
- Enregistrement des vidages
- Statistiques par zone et historique avec filtre par période
- Priorité des tournées de collecte
- Commande à distance des LED de chaque zone
- Détection de l'ESP32 hors ligne (Last Will MQTT)
- Deux profils : ADMIN et USER

## Architecture

```
ESP32 (LED, capteur HC-SR04) <-- MQTT --> Mosquitto <-- MQTT --> Backend Node.js / Express <--> MongoDB Atlas
                                                                          ^
                                                                          | API REST (JWT)
                                                                     Interface React
```

Chaque mesure est marquée `real` ou `simulated`, et l'interface affiche « réel » ou « simulé » sur chaque poubelle.

Topics MQTT (préfixe `kit-esp32/13/B/team00`) :

|     Topic       |       Sens         |                                                Contenu                                                                  |
|-----------------|--------------------|-------------------------------------------------------------------------------------------------------------------------|
| `.../telemetry` | ESP32 vers backend | `deviceId`, `timestamp`, `source`, `bins[]` (`id`, `zone`, `level`, `source`)                                           |
| `.../cmd`       | backend vers ESP32 | `{"action":"vider","poubelle":1}`, `{"action":"led","zone":1,"etat":2}` ou `{"action":"seuils","orange":50,"rouge":80}` |
| `.../status`    | ESP32 vers backend | `online` ou `offline` (Last Will)                                                                                       |

Valeurs de `etat` : -1 automatique, 0 vert, 1 orange, 2 rouge.

## Structure du dépôt

|     Dossier      |                                      Contenu                                                |
|------------------|---------------------------------------------------------------------------------------------|
| `esp32/`         |Firmware Arduino (`src/main/main.ino`), exemple de configuration (`config/config.example.h`) |
| `backend/`       | API Express, client MQTT, modèles MongoDB                                                   |
| `frontend/`      | Interface React (Vite)                                                                      |
| `database/`      | Script de seed, description des collections et index                                        |
| `documentation/` | Collection Postman, diagrammes, rapports, photos du prototype                               |

## Prérequis

Logiciels :

- [Node.js](https://nodejs.org) (version 20 ou plus récente)
- [Git](https://git-scm.com)
- [Mosquitto](https://mosquitto.org/download/)
- [Arduino IDE](https://www.arduino.cc/en/software), avec la carte ESP32 et les bibliothèques PubSubClient et ArduinoJson

Compte gratuit : [MongoDB Atlas](https://www.mongodb.com/atlas).

## Installation

### 1. Récupérer le projet

```bash
git clone https://github.com/clematis777/smart-project
cd smart-project
```

### 2. Base de données (MongoDB Atlas)

1. Créer un cluster gratuit.
2. Dans **Database Access**, créer un utilisateur avec un mot de passe (lettres et chiffres).
3. Dans **Network Access**, ajouter son adresse IP actuelle. Si le réseau change (autre Wi-Fi, partage de connexion), l'ajouter à nouveau, sinon le backend répond « Erreur serveur ».
4. Dans **Connect > Drivers**, copier l'adresse de connexion (`mongodb+srv://...`).

### 3. Broker MQTT (Mosquitto)

Créer deux comptes distincts, un pour le backend et un pour l'ESP32, puis le fichier de configuration (exemple sous Windows, dans Git Bash) :

```bash
mkdir -p /c/mqtt
"/c/Program Files/mosquitto/mosquitto_passwd" -c -b C:/mqtt/passwd backend MOT_DE_PASSE_BACKEND
"/c/Program Files/mosquitto/mosquitto_passwd" -b C:/mqtt/passwd esp32 MOT_DE_PASSE_ESP32
printf "listener 1883 0.0.0.0\nallow_anonymous false\npassword_file C:/mqtt/passwd\n" > /c/mqtt/mosquitto.conf
```

Lancer le broker (laisser la fenêtre ouverte) :

```bash
"/c/Program Files/mosquitto/mosquitto" -c C:/mqtt/mosquitto.conf -v
```

Ces fichiers contiennent des secrets : ne jamais les envoyer sur GitHub.

### 4. Backend

Créer `backend/.env` à partir de `backend/.env.example` :

```
PORT=5000
MONGO_URI=mongodb+srv://UTILISATEUR:MOT_DE_PASSE@cluster0.xxxxx.mongodb.net/smartwaste
JWT_SECRET=une_longue_suite_aleatoire_de_32_caracteres_ou_plus
MQTT_URL=mqtt://localhost:1883
MQTT_USER=backend
MQTT_PASS=MOT_DE_PASSE_BACKEND
BASE=kit-esp32/13/B/team00
ADMIN_EMAIL=admin@etu.uae.ac.ma
ADMIN_PASSWORD=au_moins_8_caracteres
```

Puis :

```bash
cd backend
npm install
npm run seed
npm start
```

`npm run seed` crée le premier compte ADMIN, les zones, les poubelles, l'équipement et les seuils. Il peut être relancé sans risque. `npm start` doit afficher `MongoDB connected` puis `MQTT connected`.

### 5. Interface

Dans un autre terminal :

```bash
cd frontend
npm install
npm run dev
```

Ouvrir http://localhost:5173. L'interface appelle le backend sur `http://localhost:5000` (modifiable avec la variable `VITE_API_URL`).

### 6. ESP32

Voir `esp32/README.md`. Résumé : copier `esp32/config/config.example.h` en `config.h` à côté de `main.ino`, renseigner le Wi-Fi, l'adresse IP du PC qui exécute Mosquitto et le compte `esp32`, puis téléverser. La carte et le PC doivent être sur le même réseau Wi-Fi (2,4 GHz).

## Utilisation

1. Se connecter avec `ADMIN_EMAIL` et `ADMIN_PASSWORD`.
2. Dans **Administration**, créer un utilisateur USER et lui attribuer des zones.
3. Se connecter avec ce compte : il ne voit que ses zones et n'a pas accès à l'administration.
4. Sur le tableau de bord, suivre les niveaux en direct (actualisation toutes les 5 secondes), consulter les alertes et la priorité des tournées.
5. Utiliser **Vider** pour enregistrer un vidage, et les boutons **Commande LED** pour piloter les LED d'une zone.
6. La page **Historique** donne les courbes, les statistiques par zone et le journal des événements.
7. Si l'ESP32 ne publie plus pendant 20 secondes (ou envoie son Last Will), l'interface affiche « hors ligne ».

## Sécurité

- Mots de passe hachés avec bcrypt, JWT avec expiration de 8 heures
- Droits ADMIN et USER, et propriété des zones, vérifiés côté serveur
- Premier ADMIN créé uniquement par le script de seed
- Validation stricte des entrées côté serveur et côté ESP32
- Journal d'audit des actions sensibles
- Secrets dans `.env` et `config.h`, jamais versionnés (`.env.example` et `config.example.h` fournis)
- Identifiants MQTT distincts pour l'ESP32 et le backend, Last Will sur `status`
- Limite connue : la liaison MQTT locale (port 1883) n'est pas chiffrée

## Tests de l'API

Importer `documentation/postman_collection.json` dans Postman. La requête **Login** enregistre le jeton automatiquement. Pour les autres requêtes, modifier la variable `url` si le backend n'est pas sur `localhost:5000`.

## Documentation

- `database/collections-et-index.md` et `database/documentation.md`
- `documentation/postman_collection.json`
- `documentation/diagrammes/`

## Équipe

|     Membre       |                Rôle                                       |
|----------------- |-----------------------------------------------------------|
| ABID     Hafsa   | Backend, base de données, interface React, video, rapport |
| BOUANANI Mohamed | Matériel, firmware ESP32, prototype                       |
