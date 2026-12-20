const { Schema, model } = require('mongoose');

const User = model('User', new Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['ADMIN', 'USER'], default: 'USER' },
  zones: [Number],
  preferences: { alertsOnly: { type: Boolean, default: false } }
}, { timestamps: true }));

const Zone = model('Zone', new Schema({
  number: { type: Number, required: true, unique: true, min: 1 },
  name: { type: String, required: true }
}));

const Device = model('Device', new Schema({
  deviceId: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  zones: [Number],
  online: { type: Boolean, default: false },
  lastSeen: Date
}));

const Bin = model('Bin', new Schema({
  binId: { type: Number, required: true, unique: true, min: 1 },
  zone: { type: Number, required: true, min: 1 },
  name: { type: String, required: true },
  level: { type: Number, default: 0, min: 0, max: 100 },
  source: { type: String, enum: ['real', 'simulated'], default: 'simulated' },
  updatedAt: Date
}));

const measureSchema = new Schema({
  deviceId: String,
  binId: Number,
  zone: Number,
  level: Number,
  source: { type: String, enum: ['real', 'simulated'] },
  timestamp: Date
});
measureSchema.index({ zone: 1, timestamp: -1 });
measureSchema.index({ binId: 1, timestamp: -1 });
// rétention : 7 jours (environ 100 000 mesures par jour)
measureSchema.index({ timestamp: 1 }, { expireAfterSeconds: 7 * 24 * 3600 });
const Measure = model('Measure', measureSchema);

const alertSchema = new Schema({
  binId: Number,
  zone: Number,
  level: Number,
  active: { type: Boolean, default: true },
  closedAt: Date
}, { timestamps: true });
// une seule alerte active par poubelle
alertSchema.index({ binId: 1 }, { unique: true, partialFilterExpression: { active: true } });
const Alert = model('Alert', alertSchema);

const Emptying = model('Emptying', new Schema({
  binId: Number,
  zone: Number,
  levelBefore: Number,
  userId: { type: Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true }));

const Settings = model('Settings', new Schema({
  orange: { type: Number, default: 50 },
  rouge: { type: Number, default: 80 }
}));

const Audit = model('Audit', new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User' },
  action: String,
  details: Object
}, { timestamps: true }));

const getSettings = () =>
  Settings.findOneAndUpdate({}, {}, { upsert: true, new: true, setDefaultsOnInsert: true });

module.exports = { User, Zone, Device, Bin, Measure, Alert, Emptying, Settings, Audit, getSettings };
