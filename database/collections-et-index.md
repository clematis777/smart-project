# Collections et index

Base MongoDB `smartwaste`, modélisée avec Mongoose (`backend/src/models/index.js`). Les champs `createdAt` et `updatedAt` ajoutés par Mongoose (option `timestamps`) ne sont pas répétés ci-dessous, sauf `bins.updatedAt` qui est géré à la main.

## Collection `users`

| Champ | Type | Rôle |
|---|---|---|
| email | String | Identifiant de connexion (minuscules, unique) |
| password | String | Mot de passe haché avec bcrypt |
| role | String | `ADMIN` ou `USER` |
| zones | [Number] | Zones autorisées pour un USER |
| preferences.alertsOnly | Boolean | Ne consulter que les alertes actives |

**Index :** `email` unique.

## Collection `zones`

| Champ | Type | Rôle |
|---|---|---|
| number | Number | Numéro de la zone (unique, minimum 1) |
| name | String | Nom affiché |

**Index :** `number` unique.

## Collection `devices`

| Champ | Type | Rôle |
|---|---|---|
| deviceId | String | Identifiant de l'ESP32 (unique) |
| name | String | Nom affiché |
| zones | [Number] | Zones couvertes par l'équipement |
| online | Boolean | État en ligne (Last Will MQTT) |
| lastSeen | Date | Dernière mesure reçue |

**Index :** `deviceId` unique.

## Collection `bins`

| Champ | Type | Rôle |
|---|---|---|
| binId | Number | Numéro de la poubelle (unique, minimum 1) |
| zone | Number | Zone de la poubelle |
| name | String | Nom affiché |
| level | Number | Dernier niveau de remplissage, de 0 à 100 |
| source | String | `real` ou `simulated` |
| updatedAt | Date | Horodatage de la dernière mesure |

**Index :** `binId` unique.

## Collection `measures`

Historique horodaté des mesures reçues par MQTT.

| Champ | Type | Rôle |
|---|---|---|
| deviceId | String | ESP32 émetteur |
| binId | Number | Poubelle mesurée |
| zone | Number | Zone de la poubelle (copiée pour filtrer sans jointure) |
| level | Number | Niveau de remplissage, de 0 à 100 |
| source | String | `real` ou `simulated` |
| timestamp | Date | Heure de la mesure |

**Index :**
- `{ zone: 1, timestamp: -1 }` : historique et statistiques par zone et par période.
- `{ binId: 1, timestamp: -1 }` : courbe d'une poubelle sur une période.
- `{ timestamp: 1 }` avec **TTL de 7 jours** : MongoDB supprime automatiquement les mesures de plus de 7 jours, ce qui limite la taille de la collection.

## Collection `alerts`

Alerte de collecte, ouverte quand le niveau atteint le seuil rouge.

| Champ | Type | Rôle |
|---|---|---|
| binId | Number | Poubelle concernée |
| zone | Number | Zone de la poubelle |
| level | Number | Niveau au moment de l'alerte |
| active | Boolean | `true` tant que la poubelle n'est pas vidée ou repassée sous le seuil |
| closedAt | Date | Date de fermeture |

**Index :** `{ binId: 1 }` **unique partiel** (uniquement si `active: true`). Il garantit une seule alerte active par poubelle, même si plusieurs mesures arrivent presque en même temps.

## Collection `emptyings`

Enregistrement des vidages.

| Champ | Type | Rôle |
|---|---|---|
| binId | Number | Poubelle vidée |
| zone | Number | Zone de la poubelle |
| levelBefore | Number | Niveau avant le vidage |
| userId | ObjectId | Utilisateur (référence vers `users`) |

**Index :** aucun index personnalisé. Les vidages sont peu nombreux.

## Collection `settings`

Un seul document, créé au premier accès.

| Champ | Type | Rôle |
|---|---|---|
| orange | Number | Seuil orange, 50 par défaut |
| rouge | Number | Seuil rouge et alerte de collecte, 80 par défaut |

**Index :** aucun.

## Collection `audits`

Journal d'audit des actions sensibles (connexion, création d'utilisateur, vidage, commande LED, changement de seuils, etc.).

| Champ | Type | Rôle |
|---|---|---|
| userId | ObjectId | Auteur de l'action (référence vers `users`) |
| action | String | Nom de l'action, par exemple `led` ou `user.create` |
| details | Object | Paramètres de l'action |

**Index :** aucun.

## Choix de modélisation

- **Référencement** : `emptyings.userId` et `audits.userId` pointent vers `users`. Les autres liens (poubelle vers zone) passent par un numéro (`zone`, `binId`), ce qui évite les jointures lourdes.
- **Duplication volontaire** : `measures` contient `zone` pour filtrer directement par zone sans consulter `bins`.
- **Rétention** : seules les mesures sont supprimées automatiquement (TTL de 7 jours). Alertes, vidages et audits sont conservés.

## Schéma

Voir `documentation/diagrammes/6-schema-collections.png`.
