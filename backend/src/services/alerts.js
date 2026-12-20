const { Alert } = require('../models');

// ouvre ou ferme l'alerte de collecte d'une poubelle
async function checkAlert(bin, level, rouge) {
  if (level >= rouge) {
    await Alert.updateOne(
      { binId: bin.binId, active: true },
      { $set: { level, zone: bin.zone } },
      { upsert: true });
  } else {
    await Alert.updateMany({ binId: bin.binId, active: true }, { active: false, closedAt: new Date() });
  }
}
module.exports = { checkAlert };
