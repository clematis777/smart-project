// Petit personnage de poubelle : se remplit selon le niveau, change d'expression selon le seuil
const COLORS = { green: '#3DDC97', orange: '#FFC93C', red: '#FF5D5D' };
const INK = '#1D1B3A';

export function binState(level, orange = 50, rouge = 80) {
  return level >= rouge ? 'red' : level >= orange ? 'orange' : 'green';
}

export default function BinArt({ level, orange = 50, rouge = 80, size = 120 }) {
  const state = binState(level, orange, rouge);
  const id = `clip-${Math.round(Math.random() * 1e6)}`;
  const shift = (100 - Math.max(0, Math.min(100, level))) * 1.12;   // corps : de y=32 à y=144

  return (
    <svg className="bin-art" width={size} height={size * 1.25} viewBox="0 0 120 150" role="img"
      aria-label={`Poubelle remplie à ${level} %`}>
      <defs>
        <clipPath id={id}><path d="M20 32H100L94 138Q93.5 144 88 144H32Q26.5 144 26 138Z" /></clipPath>
      </defs>
      <rect x="48" y="4" width="24" height="12" rx="5" fill="#fff" stroke={INK} strokeWidth="4" />
      <path d="M20 32H100L94 138Q93.5 144 88 144H32Q26.5 144 26 138Z" fill="#fff" />
      <g clipPath={`url(#${id})`}>
        <rect className="bin-fill" x="0" y="32" width="120" height="112" fill={COLORS[state]}
          style={{ transform: `translateY(${shift}px)` }} />
      </g>
      <path d="M20 32H100L94 138Q93.5 144 88 144H32Q26.5 144 26 138Z" fill="none" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <rect x="12" y="16" width="96" height="16" rx="8" fill={state === 'red' ? COLORS.red : '#fff'} stroke={INK} strokeWidth="4" />

      <circle cx="46" cy="84" r="5" fill={INK} />
      <circle cx="74" cy="84" r="5" fill={INK} />
      {state === 'green' && <>
        <path d="M46 98Q60 112 74 98" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
        <circle cx="36" cy="96" r="5" fill="#FF5D5D" opacity=".45" /><circle cx="84" cy="96" r="5" fill="#FF5D5D" opacity=".45" />
      </>}
      {state === 'orange' && <>
        <path d="M48 104H72" stroke={INK} strokeWidth="4" strokeLinecap="round" />
        <path d="M38 72L52 76M82 72L68 76" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
      </>}
      {state === 'red' && <>
        <ellipse cx="60" cy="106" rx="8" ry="9" fill={INK} />
        <path d="M38 76L52 70M82 76L68 70" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
        <path d="M96 64Q101 72 96 76Q91 72 96 64Z" fill="#4CC9F0" stroke={INK} strokeWidth="2" />
      </>}
    </svg>
  );
}
