// crée le premier ADMIN, les zones, les poubelles et l'ESP32 : npm run seed (depuis backend/)
const path = require('path');
const backend = require('module').createRequire(path.join(__dirname, '../backend/package.json'));
backend('dotenv').config({ path: path.join(__dirname, '../backend/.env') });
const mongoose = backend('mongoose');
const bcrypt = backend('bcrypt');
const { User, Zone, Bin, Device, Alert, getSettings } = backend('./src/models');

(async () => {
  const { MONGO_URI, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 8)
    throw new Error('ADMIN_EMAIL et ADMIN_PASSWORD (8 caractères minimum) requis dans .env');
  await mongoose.connect(MONGO_URI);
  await Alert.init();
  const email = ADMIN_EMAIL.toLowerCase();
  if (!(await User.exists({ email })))
    await User.create({ email, password: await bcrypt.hash(ADMIN_PASSWORD, 10), role: 'ADMIN' });
  const add = (Model, key, data) => Model.updateOne(key, { $setOnInsert: data }, { upsert: true });
  for (let z = 1; z <= 3; z++) await add(Zone, { number: z }, { name: `Zone ${z}` });
  for (let i = 1; i <= 6; i++)
    await add(Bin, { binId: i }, { zone: Math.ceil(i / 2), name: `Poubelle ${i}` });
  await add(Device, { deviceId: 'esp32-smartwaste' }, { name: 'ESP32 principal', zones: [1, 2, 3] });
  await getSettings();
  console.log('Seed terminé');
  await mongoose.disconnect();
})().catch(err => { console.error(err.message); process.exit(1); });
