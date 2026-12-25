const router = require('express').Router();
const { Zone, Bin, Device } = require('../models');
const { wrap, auth, admin, scope, is } = require('../middleware');
const account = require('../controllers/auth');
const users = require('../controllers/users');
const crud = require('../controllers/crud');
const waste = require('../controllers/waste');

router.post('/auth/login', wrap(account.login));
router.use(auth);   // tout ce qui suit exige un JWT
router.get('/auth/me', wrap(account.me));
router.put('/auth/preferences', wrap(account.preferences));

router.get('/users', admin, wrap(users.list));
router.post('/users', admin, wrap(users.create));
router.put('/users/:id', admin, wrap(users.update));
router.delete('/users/:id', admin, wrap(users.remove));

function resource(path, c) {
  router.get(path, wrap(c.list));
  router.post(path, admin, wrap(c.create));
  router.put(`${path}/:id`, admin, wrap(c.update));
  router.delete(`${path}/:id`, admin, wrap(c.remove));
}
resource('/zones', crud(Zone, { number: is.int(1, 100), name: is.text }, 'zone',
  u => u.role === 'ADMIN' ? {} : { number: { $in: u.zones } }));
resource('/bins', crud(Bin, { binId: is.int(1, 100), zone: is.int(1, 100), name: is.text }, 'bin', scope));
resource('/devices', crud(Device, { deviceId: is.text, name: is.text, zones: is.zones }, 'device',
  u => u.role === 'ADMIN' ? {} : { zones: { $in: u.zones } }));

router.get('/status', wrap(waste.status));
router.get('/measures', wrap(waste.measures));
router.get('/stats', wrap(waste.stats));
router.get('/stats/distribution', wrap(waste.distribution));
router.get('/priority', wrap(waste.priority));
router.get('/alerts', wrap(waste.alerts));
router.get('/emptyings', wrap(waste.emptyings));
router.post('/bins/:binId/empty', wrap(waste.empty));
router.post('/led', wrap(waste.led));
router.get('/settings', wrap(waste.getSettings));
router.put('/settings', admin, wrap(waste.setSettings));
router.get('/events', wrap(waste.events));
module.exports = router;
