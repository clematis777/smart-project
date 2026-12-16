import { useState } from 'react';
import { api } from '../services/api';
import { usePoll } from '../services/usePoll';
import { useAuth } from '../contexts/AuthContext.jsx';
import BinCard from '../components/BinCard.jsx';
import Table from '../components/Table.jsx';

const date = d => new Date(d).toLocaleString('fr-FR');

export default function Dashboard() {
  const { user, setUser } = useAuth();
  const bins = usePoll('/bins');
  const status = usePoll('/status');
  const alerts = usePoll('/alerts?active=true');
  const priority = usePoll('/priority');
  const settings = usePoll('/settings');
  const [message, setMessage] = useState('');

  const act = (promise, ok) => promise
    .then(() => { setMessage(ok); bins.load(); alerts.load(); priority.load(); })
    .catch(e => setMessage(e.message));
  const zones = [...new Set(bins.data.map(b => b.zone))].filter(z => z <= 3).sort();

  return (
    <>
      {bins.error && <p className="banner">{bins.error}</p>}
      {status.data.map(d => d.online
        ? <p key={d.deviceId} className="ok">● {d.name} en ligne</p>
        : <p key={d.deviceId} className="banner">⚠ {d.name} hors ligne{d.lastSeen && `, dernière mesure : ${date(d.lastSeen)}`}</p>)}
      {message && <p className="info">{message}</p>}

      <h2>Poubelles</h2>
      <div className="grid">
        {[...bins.data].sort((a, b) => a.binId - b.binId).map(b =>
          <BinCard key={b._id} bin={b} settings={settings.data}
            onEmpty={bin => act(api(`/bins/${bin.binId}/empty`, 'POST'), `${bin.name} : vidage enregistré`)} />)}
      </div>

      <h2>Priorité des tournées</h2>
      <Table head={['Rang', 'Zone', 'Score', 'Max', 'Moyenne', 'Pleines']}
        rows={priority.data.map(p => [p.rank, p.zone, p.score, `${p.max} %`, `${p.average} %`, p.full])} />

      <h2>Alertes de collecte actives</h2>
      <Table head={['Date', 'Zone', 'Poubelle', 'Niveau']} empty="Aucune alerte"
        rows={alerts.data.map(a => [date(a.createdAt), a.zone, a.binId, `${a.level} %`])} />

      <h2>Commande LED</h2>
      <div className="grid">
        {zones.map(zone => (
          <div key={zone} className="card">
            <h3>Zone {zone}</h3>
            {[['Auto', -1], ['Verte', 0], ['Orange', 1], ['Rouge', 2]].map(([label, etat]) =>
              <button key={etat} onClick={() => act(api('/led', 'POST', { zone, etat }), `Commande envoyée : zone ${zone}, ${label}`)}>{label}</button>)}
          </div>
        ))}
      </div>

      <label className="check">
        <input type="checkbox" checked={user.preferences.alertsOnly}
          onChange={e => api('/auth/preferences', 'PUT', { alertsOnly: e.target.checked }).then(setUser)} />
        Préférence : ne consulter que les alertes actives
      </label>
    </>
  );
}
