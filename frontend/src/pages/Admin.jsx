import { useEffect, useState } from 'react';
import { api } from '../services/api';
import Crud from '../components/Crud.jsx';

function Settings() {
  const [s, setS] = useState(null);
  const [message, setMessage] = useState('');
  useEffect(() => { api('/settings').then(setS).catch(e => setMessage(e.message)); }, []);
  const submit = e => {
    e.preventDefault();
    const f = e.target.elements;
    api('/settings', 'PUT', { orange: Number(f.orange.value), rouge: Number(f.rouge.value) })
      .then(() => setMessage('Seuils enregistrés')).catch(err => setMessage(err.message));
  };
  return (
    <section>
      <h2>Seuils</h2>
      {s && <form className="card filters" onSubmit={submit}>
        <label>Orange (%)<input name="orange" type="number" defaultValue={s.orange} required /></label>
        <label>Rouge, alerte (%)<input name="rouge" type="number" defaultValue={s.rouge} required /></label>
        <button className="primary">Enregistrer</button>
      </form>}
      {message && <p className="info">{message}</p>}
    </section>
  );
}

const zones = { name: 'zones', label: 'Zones (ex. 1,2)', type: 'zones' };

export default function Admin() {
  return (
    <>
      <Settings />
      <Crud title="Utilisateurs" path="/users" fields={[
        { name: 'email', label: 'E-mail', type: 'email' }, { name: 'password', label: 'Mot de passe', type: 'password' },
        { name: 'role', label: 'Rôle', options: ['USER', 'ADMIN'] }, zones]} />
      <Crud title="Zones" path="/zones" fields={[
        { name: 'number', label: 'Numéro', type: 'number' }, { name: 'name', label: 'Nom' }]} />
      <Crud title="Poubelles" path="/bins" fields={[
        { name: 'binId', label: 'Numéro', type: 'number' }, { name: 'zone', label: 'Zone', type: 'number' }, { name: 'name', label: 'Nom' }]} />
      <Crud title="Équipements ESP32" path="/devices" fields={[
        { name: 'deviceId', label: 'Identifiant' }, { name: 'name', label: 'Nom' }, zones]} />
    </>
  );
}
