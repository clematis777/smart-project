const { fail, validate, audit } = require('../middleware');

// CRUD commun aux zones, poubelles et équipements
module.exports = (Model, rules, name, filter = () => ({})) => ({
  list: async (req, res) => res.json(await Model.find(filter(req.user))),
  create: async (req, res) => {
    const doc = await Model.create(validate(req.body, rules));
    await audit(req, `${name}.create`, req.body);
    res.status(201).json(doc);
  },
  update: async (req, res) => {
    const doc = await Model.findByIdAndUpdate(req.params.id, validate(req.body, rules, true),
      { new: true, runValidators: true });
    if (!doc) throw fail(404, 'Introuvable');
    await audit(req, `${name}.update`, req.body);
    res.json(doc);
  },
  remove: async (req, res) => {
    const doc = await Model.findByIdAndDelete(req.params.id);
    if (!doc) throw fail(404, 'Introuvable');
    await audit(req, `${name}.delete`, { id: req.params.id });
    res.status(204).end();
  }
});
