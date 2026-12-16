import { useMemo, useState } from 'react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, CartesianGrid, ResponsiveContainer } from 'recharts';
import { usePoll } from '../services/usePoll';
import Table from '../components/Table.jsx';

const date = d => new Date(d).toLocaleString('fr-FR');
const COLORS = ['#2563eb', '#d97706', '#059669', '#dc2626', '#7c3aed', '#0891b2'];

export default function History() {
  const [hours, setHours] = useState(1);
  const [binId, setBinId] = useState(1);
  const from = useMemo(() => new Date(Date.now() - hours * 3600e3).toISOString(), [hours]);
  const bins = usePoll('/bins');
  const ids = bins.data.map(b => b.binId).sort((a, b) => a - b);
  const current = ids.includes(binId) ? binId : ids[0] || 1;
  // « to » est omis : le serveur prend l'heure actuelle
  const measures = usePoll(`/measures?binId=${current}&from=${from}&limit=2000`);
  const stats = usePoll(`/stats?from=${from}`);
  const alerts = usePoll('/alerts');
  const emptyings = usePoll('/emptyings');
  const events = usePoll('/events');

  return (
    <>
      <div className="filters">
        <label>Période
          <select value={hours} onChange={e => setHours(Number(e.target.value))}>
            <option value={1}>1 heure</option><option value={24}>24 heures</option><option value={168}>7 jours</option>
          </select>
        </label>
        <label>Poubelle
          <select value={current} onChange={e => setBinId(Number(e.target.value))}>
            {ids.map(i => <option key={i} value={i}>{i}</option>)}
          </select>
        </label>
      </div>

      <h2>Taux de remplissage</h2>
      <div className="card chart"><ResponsiveContainer>
        <LineChart data={measures.data.map(m => ({ time: new Date(m.timestamp).toLocaleTimeString('fr-FR'), level: m.level }))}>
          <CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="time" minTickGap={40} /><YAxis domain={[0, 100]} unit="%" /><Tooltip />
          <Line dataKey="level" name="Niveau" stroke={COLORS[0]} dot={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer></div>

      <h2>Statistiques par zone</h2>
      <div className="card chart"><ResponsiveContainer>
        <BarChart data={stats.data.map(s => ({ ...s, zone: `Zone ${s.zone}` }))}>
          <CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="zone" /><YAxis domain={[0, 100]} unit="%" /><Tooltip /><Legend />
          <Bar dataKey="average" name="Moyenne" fill={COLORS[0]} isAnimationActive={false} />
          <Bar dataKey="max" name="Maximum" fill={COLORS[1]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer></div>
      <Table head={['Zone', 'Mesures', 'Vidages']} rows={stats.data.map(s => [s.zone, s.measures, s.emptyings])} />

      <h2>Vidages</h2>
      <Table head={['Date', 'Zone', 'Poubelle', 'Niveau avant']}
        rows={emptyings.data.map(e => [date(e.createdAt), e.zone, e.binId, `${e.levelBefore} %`])} />
      <h2>Historique des alertes</h2>
      <Table head={['Date', 'Zone', 'Poubelle', 'État']}
        rows={alerts.data.map(a => [date(a.createdAt), a.zone, a.binId, a.active ? 'active' : 'close'])} />
      <h2>Commandes et événements</h2>
      <Table head={['Date', 'Utilisateur', 'Action', 'Détails']}
        rows={events.data.map(e => [date(e.createdAt), e.userId?.email || 'supprimé', e.action, JSON.stringify(e.details || {})])} />
    </>
  );
}
