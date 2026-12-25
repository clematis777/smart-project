const { Device, Bin, Measure, Alert, Emptying, Settings, Audit, getSettings } = require('../models');
const mqtt = require('../mqtt/client');
const { priority } = require('../services/priority');
const { fail, scope, checkZone, audit, validate, is } = require('../middleware');

function period(q) {
  const to = q.to ? new Date(q.to) : new Date();
  const from = q.from ? new Date(q.from) : new Date(to - 24 * 3600 * 1000);
  if (isNaN(from) || isNaN(to) || from > to) throw fail(400, 'Période invalide');
  return { $gte: from, $lte: to };
}

exports.measures = async (req, res) => {
  const filter = { ...scope(req.user), timestamp: period(req.query) };
  if (req.query.zone) {
    const zone = Number(req.query.zone);
    checkZone(req.user, zone);
    filter.zone = zone;
  }
  if (req.query.binId) filter.binId = Number(req.query.binId) || 0;
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 500, 1), 2000);
  const data = await Measure.find(filter).sort({ timestamp: -1 }).limit(limit);
  res.json(data.reverse());
};

exports.stats = async (req, res) => {
  const match = { ...scope(req.user), timestamp: period(req.query) };
  const levels = await Measure.aggregate([
    { $match: match },
    { $group: { _id: '$zone', average: { $avg: '$level' }, max: { $max: '$level' }, count: { $sum: 1 } } },
    { $sort: { _id: 1 } }
  ]);
  const emptied = await Emptying.aggregate([
    { $match: { ...scope(req.user), createdAt: match.timestamp } },
    { $group: { _id: '$zone', total: { $sum: 1 } } }
  ]);
  res.json(levels.map(z => ({
    zone: z._id, average: Math.round(z.average), max: z.max, measures: z.count,
    emptyings: emptied.find(e => e._id === z._id)?.total || 0
  })));
};

exports.distribution = async (req, res) => {
  const match = { ...scope(req.user), timestamp: period(req.query) };
  if (req.query.zone) {
    const zone = Number(req.query.zone);
    checkZone(req.user, zone);
    match.zone = zone;
  }
  const tranches = await Measure.aggregate([
    { $match: match },
    { $bucket: { groupBy: '$level', boundaries: [0, 20, 40, 60, 80, 101], default: 'autre', output: { count: { $sum: 1 } } } }
  ]);
  const labels = { 0: '0-19', 20: '20-39', 40: '40-59', 60: '60-79', 80: '80-100' };
  res.json(tranches.map(t => ({ tranche: labels[t._id] || t._id, mesures: t.count })));
};

exports.priority = async (req, res) => {
  const { rouge } = await getSettings();
  res.json(priority(await Bin.find(scope(req.user)), rouge));
};

exports.alerts = async (req, res) => {
  const filter = scope(req.user);
  if (req.query.active === 'true' || req.user.preferences.alertsOnly) filter.active = true;
  res.json(await Alert.find(filter).sort({ createdAt: -1 }).limit(200));
};

exports.empty = async (req, res) => {
  const bin = await Bin.findOne({ binId: Number(req.params.binId) || 0 });
  if (!bin) throw fail(404, 'Poubelle introuvable');
  checkZone(req.user, bin.zone);
  mqtt.publish({ action: 'vider', poubelle: bin.binId, binId: bin.binId });
  const record = await Emptying.create({ binId: bin.binId, zone: bin.zone, levelBefore: bin.level, userId: req.user._id });
  await Bin.updateOne({ _id: bin._id }, { level: 0 });
  await Alert.updateMany({ binId: bin.binId, active: true }, { active: false, closedAt: new Date() });
  await audit(req, 'bin.empty', { binId: bin.binId, zone: bin.zone });
  res.status(201).json(record);
};

exports.emptyings = async (req, res) =>
  res.json(await Emptying.find(scope(req.user)).sort({ createdAt: -1 }).limit(200));

exports.led = async (req, res) => {
  const { zone, etat } = validate(req.body, { zone: is.int(1, 3), etat: is.int(-1, 2) });
  checkZone(req.user, zone);
  mqtt.publish({ action: 'led', zone, etat });
  await audit(req, 'led', { zone, etat });
  res.status(202).json({ sent: true });
};

exports.getSettings = async (req, res) => res.json(await getSettings());

exports.setSettings = async (req, res) => {
  const data = validate(req.body, { orange: is.int(1, 99), rouge: is.int(2, 100) });
  if (data.orange >= data.rouge) throw fail(400, 'orange doit être inférieur à rouge');
  await getSettings();
  const s = await Settings.findOneAndUpdate({}, data, { new: true });
  await audit(req, 'settings.update', data);
  if (mqtt.connected()) await mqtt.sendThresholds();
  res.json(s);
};

// hors ligne si le Last Will est reçu, ou sans mesure depuis 20 s
exports.status = async (req, res) => {
  const devices = await Device.find(req.user.role === 'ADMIN' ? {} : { zones: { $in: req.user.zones } });
  res.json(devices.map(d => ({
    deviceId: d.deviceId, name: d.name, lastSeen: d.lastSeen,
    online: Boolean(d.online && d.lastSeen && Date.now() - d.lastSeen < 20000)
  })));
};

exports.events = async (req, res) => {
  const filter = req.user.role === 'ADMIN' ? {} : { userId: req.user._id };
  res.json(await Audit.find(filter).sort({ createdAt: -1 }).limit(200).populate('userId', 'email'));
};
