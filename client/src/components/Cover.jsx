// Generated landscape illustration for a place (no stock photos needed). Hue comes from the database.
export default function Cover({ hue = 190, type = 'resort', className = '', label }) {
  const water = ['resort', 'activity'].includes(type);
  const pines = ['hostel', 'camp'].includes(type);
  const h = Number(hue);
  return (
    <div className={`relative overflow-hidden ${className}`}>
      <svg viewBox="0 0 800 240" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <linearGradient id={`sky${h}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={`hsl(${h} 70% 82%)`} />
            <stop offset="1" stopColor={`hsl(${(h + 30) % 360} 60% 94%)`} />
          </linearGradient>
        </defs>
        <rect width="800" height="240" fill={`url(#sky${h})`} />
        <circle cx="520" cy="58" r="22" fill={`hsl(${(h + 180) % 360} 90% 88%)`} opacity=".9" />
        <path d="M0 150 L80 95 L160 135 L270 70 L330 120 L400 40 L470 125 L520 85 L600 130 L690 75 L800 140 V240 H0Z" fill={`hsl(${h} 25% 62%)`} />
        <path d="M378 64 L400 40 L422 66 L410 62 L400 70 L390 62Z" fill="white" opacity=".85" />
        <path d="M668 98 L690 75 L710 99 L700 95 L690 102 L680 95Z" fill="white" opacity=".7" />
        <path d="M0 175 L90 135 L170 160 L260 125 L340 165 L420 110 L500 160 L560 130 L650 165 L730 130 L800 160 V240 H0Z" fill={`hsl(${h} 30% 42%)`} />
        {water ? (
          <>
            <path d="M0 190 Q100 178 200 188 T400 186 T600 188 T800 184 V240 H0Z" fill={`hsl(${(h + 10) % 360} 65% 55%)`} />
            <path d="M40 205 H110 M200 215 H260 M330 200 H390 M470 212 H540 M620 203 H700" stroke="white" strokeOpacity=".45" strokeWidth="3" strokeLinecap="round" />
          </>
        ) : (
          <path d="M0 195 Q120 180 220 196 T420 190 T620 194 T800 188 V240 H0Z" fill={`hsl(${(h + 60) % 360} 35% 38%)`} />
        )}
        {pines && [230, 262, 520, 548, 300].map((x, i) => (
          <path key={i} d={`M${x} ${200 - (i % 2) * 8} l14 -46 l14 46Z`} fill={`hsl(150 35% ${22 + (i % 2) * 6}%)`} />
        ))}
      </svg>
      {label && <span className="absolute bottom-2 right-2 rounded-md bg-black/35 px-1.5 py-0.5 text-[10px] font-medium text-white">{label}</span>}
    </div>
  );
}
