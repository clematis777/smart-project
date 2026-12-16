const bcrypt = require('bcrypt');
const { User } = require('../models');
const { fail, validate, is, audit } = require('../middleware');

const rules = { email: is.email, password: is.password, role: is.role, zones: is.zones };

exports.list = async (req, res) => res.json(await User.find().select('-password'));

exports.create = async (req, res) => {
  const data = validate(req.body, rules);
  data.password = await bcrypt.hash(data.password, 10);
  const user = await User.create(data);
  await audit(req, 'user.create', { email: user.email, role: user.role });
  res.status(201).json({ ...user.toObject(), password: undefined });
};

exports.update = async (req, res) => {
  const data = validate(req.body, rules, true);
  if (req.params.id === String(req.user._id) && data.role === 'USER') throw fail(400, 'Impossible de retirer votre rôle ADMIN');
  if (data.password) data.password = await bcrypt.hash(data.password, 10);
  const user = await User.findByIdAndUpdate(req.params.id, data, { new: true, runValidators: true }).select('-password');
  if (!user) throw fail(404, 'Utilisateur introuvable');
  await audit(req, 'user.update', { email: user.email, fields: Object.keys(data) });
  res.json(user);
};

exports.remove = async (req, res) => {
  if (req.params.id === String(req.user._id)) throw fail(400, 'Impossible de supprimer votre propre compte');
  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) throw fail(404, 'Utilisateur introuvable');
  await audit(req, 'user.delete', { email: user.email });
  res.status(204).end();
};
