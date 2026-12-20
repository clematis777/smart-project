const required = ['MONGO_URI', 'JWT_SECRET', 'MQTT_URL', 'BASE'];
const missing = required.filter(k => !process.env[k]);
if (missing.length) {
  console.error('Variables manquantes dans .env : ' + missing.join(', '));
  process.exit(1);
}
module.exports = { PORT: 5000, ...process.env };
