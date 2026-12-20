const jwt = require('jsonwebtoken');
const { User, Audit } = require('../models');

const fail = (status, message) => Object.assign(new Error(message), { status });
const wrap = fn => (req, res, next) => fn(req, res, next).catch(next);

const auth = wrap(async (req, res, next) => {
  const token = (req.headers.authorization || '').replace(/^Bearer /, '');
  let id;
  try { id = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] }).id; }
  catch { throw fail(401, 'Authentification requise'); }
  req.user = await User.findById(id).select('-password');
  if (!req.user) throw fail(401, 'Compte supprimé');
  next();
});

const admin = (req, res, next) =>
  req.user.role === 'ADMIN' ? next() : next(fail(403, 'Réservé à ADMIN'));

// zones visibles : toutes pour ADMIN, les siennes pour USER
const scope = user => user.role === 'ADMIN' ? {} : { zone: { $in: user.zones } };
const checkZone = (user, zone) => {
  if (user.role !== 'ADMIN' && !user.zones.includes(zone)) throw fail(403, 'Zone non autorisée');
};

const audit = (req, action, details) => Audit.create({ userId: req.user._id, action, details });

// validation stricte : seuls les champs déclarés et valides sont acceptés
const is = {
  int: (min, max) => v => Number.isInteger(v) && v >= min && v <= max,
  text: v => typeof v === 'string' && v.trim().length > 0 && v.length <= 100,
  email: v => typeof v === 'string' && /^\S+@\S+\.\S+$/.test(v),
  password: v => typeof v === 'string' && v.length >= 8 && v.length <= 72,
  role: v => ['ADMIN', 'USER'].includes(v),
  zones: v => Array.isArray(v) && v.every(z => Number.isInteger(z) && z > 0),
  bool: v => typeof v === 'boolean'
};
function validate(body, rules, partial = false) {
  const data = {};
  const extra = Object.keys(body || {}).filter(k => !rules[k]);
  if (extra.length) throw fail(400, 'Champ non autorisé : ' + extra.join(', '));
  for (const [key, ok] of Object.entries(rules)) {
    const v = body?.[key];
    if (v === undefined && partial) continue;
    if (!ok(v)) throw fail(400, 'Champ invalide : ' + key);
    data[key] = v;
  }
  return data;
}
module.exports = { fail, wrap, auth, admin, scope, checkZone, audit, validate, is };
