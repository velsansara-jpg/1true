import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Check, Minus } from 'lucide-react';
import { api } from '../lib/api';
import { CROWD, fmtUZS, timeAgo, TYPE_LABEL } from '../lib/format';
import { ErrorBox, Spinner, TrustScore } from '../components/ui';
import Cover from '../components/Cover';

export default function Compare() {
  const [params] = useSearchParams();
  const slugs = (params.get('slugs') || '').split(',').filter(Boolean).slice(0, 3);
  const [places, setPlaces] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => {
    Promise.all(slugs.map((s) => api(`/places/${s}`))).then(setPlaces).catch((e) => setError(e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.get('slugs')]);
  if (error) return <div className="mx-auto max-w-3xl px-6 py-16"><ErrorBox>{error}</ErrorBox></div>;
  if (!places) return <Spinner />;

  const amenities = [...new Set(places.flatMap((p) => p.amenities))];
  const bestTrust = Math.max(...places.map((p) => p.trustScore ?? 0));
  const cheapest = Math.min(...places.map((p) => p.priceFrom));
  const rows = [
    ['Trust score', (p) => <span className="inline-flex items-center gap-2"><TrustScore score={p.trustScore} />{p.trustScore === bestTrust && p.trustScore != null && <span className="text-xs font-semibold text-brand">Highest</span>}</span>],
    ['QR-verified reviews', (p) => (p.isVerified ? p.verifiedReviews : <span className="text-muted">None, not connected</span>)],
    ['Today on site', (p) => (p.live24h.latest
      ? <span className={`chip ${CROWD[p.live24h.latest.crowd].cls}`}><span className={`h-2 w-2 rounded-full ${CROWD[p.live24h.latest.crowd].dot}`} />{CROWD[p.live24h.latest.crowd].label}, {timeAgo(p.live24h.latest.created_at)}</span>
      : <span className="text-muted">No update today</span>)],
    ['Price from', (p) => <span>{fmtUZS(p.priceFrom)}{p.priceFrom === cheapest && <span className="ml-2 text-xs font-semibold text-brand">Lowest</span>}</span>],
    ['1True Pass', (p) => (p.passPercent ? <span className="font-semibold text-points">−{p.passPercent}%</span> : <span className="text-muted">Not a partner</span>)],
    ['Check-ins this week', (p) => (p.isVerified ? p.checkins7d : <span className="text-muted">Unknown</span>)],
    ['Old reviews flagged by AI', (p) => `${p.oldReviewsFlagged} of ${p.oldReviews}`],
    ['Friends who went', (p) => (p.friendsVisited?.length ? p.friendsVisited.map((f) => f.name).join(', ') : <span className="text-muted">Nobody yet</span>)],
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <Link to="/saved" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"><ArrowLeft size={15} /> Saved places</Link>
      <h1 className="text-4xl font-bold tracking-tight">Compare places</h1>
      <div className="card mt-6 overflow-x-auto">
        <table className="w-full min-w-[720px] table-fixed text-sm">
          <thead>
            <tr>
              <th className="w-56 p-4" />
              {places.map((p) => (
                <th key={p.slug} className="p-4 text-left align-top font-normal">
                  <Cover hue={p.cover} type={p.type} className="h-24 rounded-xl" />
                  <Link to={`/place/${p.slug}`} className="mt-3 block font-display text-lg font-bold text-ink hover:text-brand">{p.name}</Link>
                  <div className="text-xs text-muted">{p.area}, {TYPE_LABEL[p.type].toLowerCase()}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, cell]) => (
              <tr key={label} className="border-t border-line">
                <td className="p-4 text-muted">{label}</td>
                {places.map((p) => <td key={p.slug} className="p-4 text-ink">{cell(p)}</td>)}
              </tr>
            ))}
            {amenities.map((a) => (
              <tr key={a} className="border-t border-line">
                <td className="p-4 text-muted">{a}</td>
                {places.map((p) => <td key={p.slug} className="p-4">{p.amenities.includes(a) ? <span className="inline-flex items-center gap-1.5 text-brand"><Check size={16} /> Yes</span> : <span className="inline-flex items-center gap-1.5 text-muted"><Minus size={16} /> No</span>}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
