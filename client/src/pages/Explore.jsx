import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BadgeCheck, MapPin, Search, SlidersHorizontal } from 'lucide-react';
import { useApi } from '../lib/api';
import { CROWD, TYPE_LABEL, fmtUZS, timeAgo } from '../lib/format';
import { Spinner, TrustScore, ErrorBox } from '../components/ui';
import Cover from '../components/Cover';
import MapView from '../components/MapView';

const AMENITIES = ['Pool', 'Kids zone', 'Breakfast', 'Parking', 'Lake access', 'Guides'];

export default function Explore() {
  const [q, setQ] = useState('');
  const [types, setTypes] = useState([]);
  const [area, setArea] = useState('');
  const [amen, setAmen] = useState([]);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [sort, setSort] = useState('trust');
  const [hover, setHover] = useState(null);
  const nav = useNavigate();

  const qs = new URLSearchParams({ q, type: types.join(','), area, amenity: amen.join(','), verifiedOnly: verifiedOnly ? '1' : '', sort }).toString();
  const { data, error, loading } = useApi(`/places?${qs}`);
  const places = useMemo(() => data?.places || [], [data]);
  const toggle = (arr, set, v) => set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between lg:gap-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Places to rest near Tashkent</h1>
          <p className="mt-1 text-ink-soft">Sorted by trust score — calculated only from reviews of guests who checked in with a live QR.</p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-80">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input className="input !pl-10" placeholder="Search: Charvak, pool, hostel…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <select className="input sm:!w-52" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="trust">Sort: Trust score</option>
            <option value="fresh">Sort: Most updates today</option>
            <option value="price">Sort: Price (low first)</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr_minmax(380px,0.85fr)] gap-6">
        {/* filters */}
        <aside className="hidden space-y-6 lg:block">
          <div className="flex items-center gap-2 text-sm font-semibold"><SlidersHorizontal size={16} /> Filters</div>
          <label className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface px-3.5 py-3 text-sm font-medium cursor-pointer">
            <span className="flex items-center gap-2"><BadgeCheck size={16} className="text-brand" /> Verified only</span>
            <input type="checkbox" className="h-4 w-4 accent-[var(--color-brand)]" checked={verifiedOnly} onChange={(e) => setVerifiedOnly(e.target.checked)} />
          </label>
          <div>
            <div className="label mb-2">Type</div>
            <div className="space-y-1.5">
              {Object.entries(TYPE_LABEL).map(([k, v]) => (
                <label key={k} className="flex items-center gap-2.5 text-sm cursor-pointer">
                  <input type="checkbox" className="h-4 w-4 accent-[var(--color-brand)]" checked={types.includes(k)} onChange={() => toggle(types, setTypes, k)} /> {v}
                </label>
              ))}
            </div>
          </div>
          <div>
            <div className="label mb-2">Area</div>
            <select className="input" value={area} onChange={(e) => setArea(e.target.value)}>
              <option value="">All areas</option>
              {(data?.areas || []).map((a) => <option key={a}>{a}</option>)}
            </select>
          </div>
          <div>
            <div className="label mb-2">Must have</div>
            <div className="flex flex-wrap gap-1.5">
              {AMENITIES.map((a) => (
                <button key={a} onClick={() => toggle(amen, setAmen, a)}
                  className={`chip border cursor-pointer ${amen.includes(a) ? 'border-brand bg-brand-soft text-brand' : 'border-line bg-surface text-ink-soft'}`}>{a}</button>
              ))}
            </div>
          </div>
        </aside>

        {/* list */}
        <div>
          <ErrorBox>{error}</ErrorBox>
          {loading && !data ? <Spinner /> : (
            <>
              <div className="mb-3 flex items-center justify-between text-sm text-muted">
                <span>{places.length} place{places.length === 1 ? '' : 's'}</span>
                <label className="flex items-center gap-2 lg:hidden"><input type="checkbox" className="h-4 w-4 accent-[var(--color-brand)]" checked={verifiedOnly} onChange={(e) => setVerifiedOnly(e.target.checked)} /> Verified only</label>
              </div>
              <div className="space-y-3">
                {places.map((p) => (
                  <Link key={p.slug} to={`/place/${p.slug}`} onMouseEnter={() => setHover(p.slug)} onMouseLeave={() => setHover(null)}
                    className={`card flex overflow-hidden transition-shadow hover:shadow-lg hover:shadow-ink/5 ${hover === p.slug ? 'border-brand' : ''} ${p.isVerified ? '' : 'opacity-90'}`}>
                    <Cover hue={p.cover} type={p.type} className={`w-24 shrink-0 sm:w-40 ${p.isVerified ? '' : 'grayscale-[60%]'}`} />
                    <div className="flex min-w-0 flex-1 flex-col p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="truncate font-semibold">{p.name}</div>
                          <div className="mt-0.5 flex items-center gap-1 text-xs text-muted"><MapPin size={12} /> {p.area}, {TYPE_LABEL[p.type].toLowerCase()}</div>
                        </div>
                        <TrustScore score={p.trustScore} />
                      </div>
                      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                        {p.isVerified ? (
                          <>
                            <span className="chip bg-brand-soft text-brand"><BadgeCheck size={12} /> {p.verifiedReviews} QR-verified reviews</span>
                            {p.live24h.latest ? (
                              <span className={`chip ${CROWD[p.live24h.latest.crowd].cls}`}><span className={`h-2 w-2 rounded-full ${CROWD[p.live24h.latest.crowd].dot}`} />{CROWD[p.live24h.latest.crowd].label} today, {timeAgo(p.live24h.latest.created_at)}</span>
                            ) : <span className="chip bg-surface-2 text-ink-soft">No updates today</span>}
                          </>
                        ) : (
                          <span className="chip bg-surface-2 text-ink-soft">{p.oldReviews} old reviews, {p.oldReviewsFlagged} look suspicious</span>
                        )}
                      </div>
                      <div className="mt-auto flex items-center justify-between pt-3 text-sm">
                        <span className="text-ink-soft">from <b className="text-ink">{fmtUZS(p.priceFrom)}</b></span>
                        {p.isVerified && <span className="text-xs text-muted">{p.checkins7d} check-ins this week</span>}
                      </div>
                    </div>
                  </Link>
                ))}
                {!places.length && <div className="card p-10 text-center text-muted">No places match these filters.</div>}
              </div>
            </>
          )}
        </div>

        {/* map */}
        <div className="sticky top-24 hidden h-[calc(100vh-8rem)] overflow-hidden rounded-2xl border border-line lg:block">
          <MapView places={places} activeSlug={hover} onSelect={(slug) => nav(`/place/${slug}`)} />
        </div>
      </div>
    </div>
  );
}
