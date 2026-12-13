import Medal from './Medal';
import { fmtDate } from '../lib/format';

export function LevelBar({ level }) {
  const span = level.nextAt ? level.nextAt - level.from : 1;
  const pct = level.nextAt ? Math.min(1, (level.points - level.from) / span) : 1;
  return (
    <div>
      <div className="flex items-baseline justify-between text-sm">
        <span><span className="text-muted">Level {level.index}</span> <b className="font-display text-lg text-ink">{level.name}</b></span>
        {level.nextAt && <span className="text-muted">{level.nextAt - level.points} points to {level.nextName}</span>}
      </div>
      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-line">
        <div className="h-full rounded-full bg-gradient-to-r from-brand to-[#9B8CFF]" style={{ width: `${pct * 100}%` }} />
      </div>
    </div>
  );
}

export function MedalsGrid({ medals, size = 84 }) {
  const earned = medals.filter((m) => m.earned).length;
  return (
    <div>
      <div className="mb-4 flex items-baseline justify-between">
        <h2 className="text-xl font-bold">Medals</h2>
        <span className="text-sm text-muted">{earned} of {medals.length} earned</span>
      </div>
      <div className="grid grid-cols-3 sm:grid-cols-5 gap-x-4 gap-y-6">
        {medals.map((m) => (
          <div key={m.id} className="flex flex-col items-center text-center">
            <Medal medal={m} size={size} />
            <div className={`mt-2 text-sm font-semibold ${m.earned ? 'text-ink' : 'text-muted'}`}>{m.title}</div>
            <div className="text-xs leading-snug text-muted">{m.earned ? `Earned ${fmtDate(m.earnedAt)}` : `${m.progress} of ${m.target}: ${m.desc.toLowerCase()}`}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
