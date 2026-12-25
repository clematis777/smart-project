# Documentation de la base de données

Base : **MongoDB Atlas**, base `smartwaste`. Accès par Mongoose depuis le backend. La description des collections et des index est dans `collections-et-index.md`.

## 1. Initialisation (script de seed)

Le premier compte ADMIN ne peut être créé que par le script `database/seed.js`. Aucune route de l'API ne permet de créer un ADMIN sans être déjà connecté en ADMIN.

Variables nécessaires dans `backend/.env` :

```
MONGO_URI=mongodb+srv://UTILISATEUR:MOT_DE_PASSE@cluster0.xxxxx.mongodb.net/smartwaste
ADMIN_EMAIL=admin@etu.uae.ac.ma
ADMIN_PASSWORD=au_moins_8_caracteres
```

Lancement :

```bash
cd backend
npm install
npm run seed
```

Le script crée, s'ils n'existent pas déjà :

| Donnée | Contenu |
|---|---|
| Compte ADMIN | `ADMIN_EMAIL`, mot de passe haché avec bcrypt |
| Zones | Zone 1, Zone 2, Zone 3 |
| Poubelles | 6 poubelles, 2 par zone (la poubelle 1 est la poubelle réelle) |
| Équipement | `esp32-smartwaste`, zones 1 à 3 |
| Seuils | orange 50 %, rouge 80 % |

Il est **relançable sans risque** : chaque insertion utilise `$setOnInsert` avec `upsert`, donc rien n'est écrasé ni dupliqué. Il appelle aussi `Alert.init()` pour créer l'index unique partiel des alertes.

Les autres utilisateurs (rôle USER ou ADMIN) se créent ensuite depuis la page Administration du site.

## 2. Écriture des données

| Collection | Écrite par | Quand |
|---|---|---|
| `measures`, `bins` | client MQTT du backend | à chaque message `telemetry` valide |
| `alerts` | client MQTT, route de vidage | niveau supérieur ou égal au seuil rouge : ouverture ; niveau plus bas ou vidage : fermeture |
| `emptyings` | route `POST /api/bins/:binId/empty` | chaque vidage |
| `devices` | client MQTT | `online` (Last Will) et `lastSeen` |
| `audits` | contrôleurs | actions sensibles |

Validation des mesures avant stockage : `deviceId` connu, `timestamp` à moins de 5 minutes de l'heure du serveur, `id` entier, `level` entre 0 et 100, `source` égal à `real` ou `simulated`. Un message invalide est ignoré sans arrêter le backend.

## 3. Requêtes d'agrégation

**Statistiques par zone** (`GET /api/stats`) : niveau moyen, maximum et nombre de mesures sur une période.

```js
db.measures.aggregate([
  { $match: { timestamp: { $gte: ISODate("2026-12-19"), $lte: ISODate("2026-12-20") } } },
  { $group: { _id: "$zone", average: { $avg: "$level" }, max: { $max: "$level" }, count: { $sum: 1 } } },
  { $sort: { _id: 1 } }
])
```

Elle utilise l'index `{ timestamp: 1 }`. Pour un USER, un filtre sur `zone` est ajouté au `$match` (index `{ zone: 1, timestamp: -1 }`).

**Nombre de vidages par zone**, sur la même période :

```js
db.emptyings.aggregate([
  { $match: { createdAt: { $gte: ISODate("2026-12-19"), $lte: ISODate("2026-12-20") } } },
  { $group: { _id: "$zone", total: { $sum: 1 } } }
])
```

**Répartition des niveaux par tranche** (`GET /api/stats/distribution`) : nombre de mesures par tranche de 20 % sur une période, avec un filtre `zone` facultatif. Un USER ne peut demander que ses zones.

```js
db.measures.aggregate([
  { $match: { timestamp: { $gte: ISODate("2026-12-19"), $lte: ISODate("2026-12-20") } } },
  { $bucket: {
      groupBy: "$level",
      boundaries: [0, 20, 40, 60, 80, 101],
      default: "autre",
      output: { count: { $sum: 1 } }
  } }
])
```

Les tranches sans mesure n'apparaissent pas dans le résultat. La borne 101 inclut le niveau 100 dans la dernière tranche (80-100).

**Priorité des tournées** (`GET /api/priority`) : calculée en JavaScript dans `backend/src/services/priority.js`, à partir des niveaux actuels de `bins`. Pour chaque zone :

```
score = 0,6 × niveau maximum + 0,4 × niveau moyen + 10 × nombre de poubelles pleines
```

Une poubelle est « pleine » si son niveau atteint le seuil rouge. Les zones sont classées par score décroissant. Ce calcul n'utilise pas de pipeline MongoDB, car il ne porte que sur 6 documents.

## 4. Choix de persistance

**Imbrication ou référencement.** Les entités sont séparées en collections (`bins`, `zones`, `measures`) et reliées par des numéros (`zone`, `binId`). Une mesure imbriquée dans une poubelle ferait grossir le document sans limite. Seules les préférences utilisateur sont imbriquées (`preferences.alertsOnly`), car elles sont toujours lues avec l'utilisateur.

**Collection standard ou Time Series.** Les mesures sont dans une collection standard avec des index composés sur `timestamp`. Une collection Time Series aurait été adaptée à ce volume de mesures horodatées. Elle n'a pas été retenue : le TTL et les index suffisent pour ce projet, et la collection standard reste plus simple à interroger avec Mongoose.

**Indexation.** Chaque index correspond à une requête de l'API : historique d'une poubelle (`binId`, `timestamp`), statistiques d'une zone (`zone`, `timestamp`), unicité d'une alerte active par poubelle (index unique partiel).

**Rétention.** Un index TTL supprime les mesures de plus de 7 jours. Alertes, vidages et audits sont conservés.

## 5. Vérification dans MongoDB Atlas

Dans Atlas : **Browse Collections**, base `smartwaste`. Après `npm run seed`, `users`, `zones`, `bins`, `devices` et `settings` existent. Après les premières mesures, `measures` et `alerts` apparaissent. Les index se voient dans l'onglet **Indexes** de chaque collection.
