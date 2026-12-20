const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { User } = require('../models');
const { fail, validate, is, audit } = require('../middleware');

const publicUser = u => ({ id: u._id, email: u.email, role: u.role, zones: u.zones, preferences: u.preferences });

exports.login = async (req, res) => {
  const { email, password } = validate(req.body, { email: is.email, password: is.text });
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user || !(await bcrypt.compare(password, user.password))) throw fail(401, 'Identifiants incorrects');
  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '8h' });
  req.user = user;
  await audit(req, 'login');
  res.json({ token, user: publicUser(user) });
};

exports.me = async (req, res) => res.json(publicUser(req.user));

exports.preferences = async (req, res) => {
  req.user.preferences = validate(req.body, { alertsOnly: is.bool });
  await req.user.save();
  res.json(publicUser(req.user));
};
