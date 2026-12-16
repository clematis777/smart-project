require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const env = require('./src/config');
const mqtt = require('./src/mqtt/client');
const routes = require('./src/routes');

const app = express();
app.use(cors());
app.use(express.json({ limit: '10kb' }));
app.get('/api/health', (req, res) => res.json({ status: 'ok', mqtt: mqtt.connected() }));
app.use('/api', routes);
app.use((req, res) => res.status(404).json({ error: 'Route inconnue' }));
app.use((err, req, res, next) => {
  if (err.code === 11000) return res.status(409).json({ error: 'Cet élément existe déjà' });
  const status = err.status || (err.name === 'ValidationError' || err.name === 'CastError' ? 400 : 500);
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? 'Erreur serveur' : err.message });
});

mongoose.connect(env.MONGO_URI)
  .then(() => {
    console.log('MongoDB connected');
    mqtt.start();
    app.listen(env.PORT, () => console.log(`Server started on port ${env.PORT}`));
  })
  .catch(err => { console.error(err.message); process.exit(1); });
