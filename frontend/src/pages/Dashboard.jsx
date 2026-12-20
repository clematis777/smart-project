import { useState } from 'react';
import { api } from '../services/api';
import { usePoll } from '../services/usePoll';
import { useAuth } from '../contexts/AuthContext.jsx';
import BinCard from '../components/BinCard.jsx';
import Table from '../components/Table.jsx';

const date = d => new Date(d).toLocaleString('fr-FR');
const LEDS = [['Auto', -1, 'auto'], ['Verte', 0, 'green'], ['Orange', 1, 'orange'], ['Rouge', 2, 'red']];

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
      <div className="status-row">
        {status.data.map(d => d.online
          ? <p key={d.deviceId} className="pill ok"><i />{d.name} en ligne</p>
          : <p key={d.deviceId} className="pill off"><i />{d.name} hors ligne{d.lastSeen && `, dernière mesure : ${date(d.lastSeen)}`}</p>)}
      </div>
      {message && <p className="info">{message}</p>}

      <h2>Poubelles</h2>
      <div className="grid bins">
        {[...bins.data].sort((a, b) => a.binId - b.binId).map(b =>
          <BinCard key={b._id} bin={b} settings={settings.data}
            onEmpty={bin => act(api(`/bins/${bin.binId}/empty`, 'POST'), `${bin.name} : vidage enregistré`)} />)}
      </div>

      <div className="duo">
        <section>
          <h2>Priorité des tournées</h2>
          {priority.data.length === 0 && <p className="muted">Aucune donnée</p>}
          <ol className="route">
            {priority.data.map(p => (
              <li key={p.zone} className={`rank-${Math.min(p.rank, 3)}`}>
                <span className="rank">{p.rank}</span>
                <div className="route-info">
                  <strong>Zone {p.zone}</strong>
                  <span className="muted">Max {p.max} %, moyenne {p.average} %, {p.full} pleine{p.full > 1 ? 's' : ''}</span>
                </div>
                <span className="score" title="Score de priorité">{p.score}</span>
              </li>
            ))}
          </ol>
        </section>

        <section>
          <h2>Alertes de collecte actives</h2>
          <Table head={['Date', 'Zone', 'Poubelle', 'Niveau']} empty="Aucune alerte, tout est calme."
            rows={alerts.data.map(a => [date(a.createdAt), a.zone, a.binId, `${a.level} %`])} />
        </section>
      </div>

      <h2>Commande LED</h2>
      <div className="grid leds">
        {zones.map(zone => (
          <div key={zone} className="card">
            <h3>Zone {zone}</h3>
            <div className="led-buttons">
              {LEDS.map(([label, etat, tone]) =>
                <button key={etat} className={`led ${tone}`}
                  onClick={() => act(api('/led', 'POST', { zone, etat }), `Commande envoyée : zone ${zone}, ${label}`)}>{label}</button>)}
            </div>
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
