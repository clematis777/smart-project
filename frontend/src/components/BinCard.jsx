export default function BinCard({ bin, settings, onEmpty }) {
  const color = bin.level >= settings.rouge ? 'red' : bin.level >= settings.orange ? 'orange' : 'green';
  const real = bin.source === 'real';
  return (
    <div className="card">
      <h3>{bin.name}</h3>
      <p className="muted">Zone {bin.zone} · <span className="tag">{real ? 'réel' : 'simulé'}</span></p>
      <p className="level">{bin.level} %</p>
      <div className="gauge"><div className={color} style={{ width: `${bin.level}%` }} /></div>
      <button onClick={() => onEmpty(bin)}>Vider</button>
    </div>
  );
}
