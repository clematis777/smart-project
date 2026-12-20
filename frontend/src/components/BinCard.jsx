import BinArt, { binState } from './BinArt.jsx';

export default function BinCard({ bin, settings, onEmpty }) {
  const state = binState(bin.level, settings.orange, settings.rouge);
  const real = bin.source === 'real';
  return (
    <div className={`card bin ${state}`}>
      <BinArt level={bin.level} orange={settings.orange} rouge={settings.rouge} size={92} />
      <h3>{bin.name}</h3>
      <p className="meta">
        <span className="chip">Zone {bin.zone}</span>
        <span className={`tag ${real ? 'real' : ''}`}>{real ? 'réel' : 'simulé'}</span>
      </p>
      <p className="level">{bin.level} %</p>
      <button onClick={() => onEmpty(bin)}>Vider</button>
    </div>
  );
}
