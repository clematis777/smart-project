const mqtt = require('mqtt');
const { Device, Bin, Measure, getSettings } = require('../models');
const { checkAlert } = require('../services/alerts');

let client;
const connected = () => Boolean(client && client.connected);

function publish(command, suffix = 'cmd') {
  if (!connected()) throw Object.assign(new Error('Broker MQTT indisponible'), { status: 503 });
  client.publish(`${process.env.BASE}/${suffix}`, JSON.stringify(command), { qos: 1 });
}

async function sendThresholds() {
  const s = await getSettings();
  publish({ orange: s.orange, rouge: s.rouge }, 'config');
}

async function telemetry(data) {
  const device = await Device.findOne({ deviceId: String(data.deviceId) });
  if (!device || !Array.isArray(data.bins) || data.bins.length > 20) return;
  const time = new Date(Number(data.timestamp) * 1000);
  if (isNaN(time) || Math.abs(Date.now() - time) > 5 * 60 * 1000) return;

  const { rouge } = await getSettings();
  for (const m of data.bins) { if (m) m.id = m.id ?? m.binId;
    if (!m || !Number.isInteger(m.id) || typeof m.level !== 'number'
        || m.level < 0 || m.level > 100 || !['real', 'simulated'].includes(m.source)) continue;
    const bin = await Bin.findOneAndUpdate(
      { binId: m.id }, { level: m.level, source: m.source, updatedAt: time });
    if (!bin) continue;
    await Measure.create({ deviceId: device.deviceId, binId: bin.binId, zone: bin.zone,
                           level: m.level, source: m.source, timestamp: time });
    await checkAlert(bin, m.level, rouge);
  }
  await Device.updateOne({ _id: device._id }, { online: true, lastSeen: new Date() });
}

function start() {
  const base = process.env.BASE;
  client = mqtt.connect(process.env.MQTT_URL, {
    username: process.env.MQTT_USER, password: process.env.MQTT_PASS, reconnectPeriod: 5000
  });
  client.on('connect', () => {
    console.log('MQTT connected');
    client.subscribe([`${base}/telemetry`, `${base}/status`], { qos: 1 });
  });
  client.on('error', err => console.error('MQTT :', err.message));
  client.on('message', async (topic, payload) => {
    try {
      if (topic === `${base}/status`) {
        const online = payload.toString() === 'online';
        await Device.updateMany({}, { online });   // un seul ESP32 par équipe
        if (online) await sendThresholds();
      } else {
        await telemetry(JSON.parse(payload.toString()));
      }
    } catch (err) {
      console.error('Message MQTT ignoré :', err.message);
    }
  });
}
module.exports = { start, publish, sendThresholds, connected };
