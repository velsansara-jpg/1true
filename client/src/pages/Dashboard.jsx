import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BadgeCheck, ExternalLink, Gift, MessageSquare, MonitorSmartphone, Plus, Repeat, ShieldCheck, Star, Users, ScanSearch, PenLine } from 'lucide-react';
import { api, useApi, useAuth, hrefFor } from '../lib/api';
import { fmtDate, timeAgo } from '../lib/format';
import { ErrorBox, Spinner, Stars } from '../components/ui';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function Kpi({ icon: Icon, label, value, hint, tone = 'bg-brand-soft text-brand' }) {
  return (
    <div className="card p-4">
      <div className="flex items-center gap-2 text-xs font-medium text-muted"><span className={`inline-flex h-7 w-7 items-center justify-center rounded-lg ${tone}`}><Icon size={14} /></span>{label}</div>
      <div className="mt-2 text-2xl font-bold tabular-nums">{value}</div>
      {hint && <div className="text-xs text-muted">{hint}</div>}
    </div>
  );
}

function ReviewItem({ r, onReplied }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [error, setError] = useState(null);
  async function send() {
    try { await api(`/owner/reviews/${r.id}/reply`, { method: 'POST', body: { text } }); setOpen(false); onReplied(); }
    catch (e) { setError(e.message); }
  }
  return (
    <div className="card p-5">
      <div className="flex items-center gap-2">
        <span className="font-semibold">{r.author}</span>
        <span className="chip bg-brand-soft text-brand"><BadgeCheck size={12} /> QR verified</span>
        <span className="text-xs text-muted">{r.authorVisits} visits · {timeAgo(r.createdAt)}</span>
        <span className="ml-auto"><Stars value={r.rating} /></span>
      </div>
      <p className="mt-2 text-sm text-ink-soft">{r.text}</p>
      {r.ownerReply ? (
        <div className="mt-3 rounded-xl bg-paper px-4 py-2.5 text-sm"><b>Your reply:</b> {r.ownerReply}</div>
      ) : open ? (
        <div className="mt-3 space-y-2">
          <textarea className="input min-h-20" placeholder="Thank the guest or explain what you’ll fix. Replies never change the rating." value={text} onChange={(e) => setText(e.target.value)} />
          <ErrorBox>{error}</ErrorBox>
          <div className="flex gap-2"><button onClick={send} className="btn-primary">Publish reply</button><button onClick={() => setOpen(false)} className="btn-ghost">Cancel</button></div>
        </div>
      ) : (
        <button onClick={() => setOpen(true)} className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand cursor-pointer"><MessageSquare size={14} /> Reply</button>
      )}
    </div>
  );
}

function DealForm({ slug, onCreated }) {
  const [f, setF] = useState({ title: '', description: '', pointsCost: 100, percentOff: '', validDays: 30 });
  const [error, setError] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  async function submit(e) {
    e.preventDefault(); setError(null);
    try { await api(`/owner/places/${slug}/deals`, { method: 'POST', body: { ...f, percentOff: f.percentOff || null } }); setF({ ...f, title: '', description: '', percentOff: '' }); onCreated(); }
    catch (err) { setError(err.message); }
  }
  return (
    <form onSubmit={submit} className="card space-y-3 p-5">
      <div className="font-semibold">Create a deal for 1True guests</div>
      <input className="input" placeholder="Title, e.g. Free kids pool pass" value={f.title} onChange={set('title')} />
      <textarea className="input min-h-16" placeholder="Short description" value={f.description} onChange={set('description')} />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
        <label className="text-xs text-muted">Points cost<input type="number" min="0" className="input mt-1" value={f.pointsCost} onChange={set('pointsCost')} /></label>
        <label className="text-xs text-muted">Discount %<input type="number" min="0" max="90" className="input mt-1" placeholder="—" value={f.percentOff} onChange={set('percentOff')} /></label>
        <label className="text-xs text-muted">Valid days<input type="number" min="1" className="input mt-1" value={f.validDays} onChange={set('validDays')} /></label>
      </div>
      <ErrorBox>{error}</ErrorBox>
      <button className="btn-primary w-full"><Plus size={16} /> Publish deal</button>
      <p className="text-xs text-muted">Deals appear in a separate “Deals” tab. They don’t depend on ratings and never change your trust score.</p>
    </form>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const places = useApi('/owner/places');
  const [slug, setSlug] = useState(null);
  const [tab, setTab] = useState('overview');
  useEffect(() => { if (!slug && places.data?.length) setSlug(places.data[0].slug); }, [places.data, slug]);
  const stats = useApi(slug ? `/owner/places/${slug}/stats` : null);

  if (places.error) return <div className="mx-auto max-w-3xl px-6 py-16"><ErrorBox>{places.error}</ErrorBox></div>;
  if (!places.data) return <Spinner />;
  const s = stats.data;
  const title = user.role === 'hostel' ? 'Hostel dashboard' : 'Organizer dashboard';

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="text-[15px] font-medium text-brand">{title}</div>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">{s?.place.name || '…'}</h1>
        </div>
        {s && (
          <div className="flex gap-2">
            <Link to={`/place/${slug}`} className="btn-ghost"><ExternalLink size={16} /> Public page</Link>
            <a href={hrefFor(s.kioskUrl)} target="_blank" rel="noreferrer" className="btn-dark"><MonitorSmartphone size={16} /> Open reception kiosk</a>
          </div>
        )}
      </div>

      {places.data.length > 1 && (
        <div className="mb-6 flex gap-2 overflow-x-auto">
          {places.data.map((p) => (
            <button key={p.slug} onClick={() => { setSlug(p.slug); setTab('overview'); }}
              className={`shrink-0 whitespace-nowrap rounded-xl border px-4 py-2 text-sm font-semibold cursor-pointer ${p.slug === slug ? 'border-brand bg-surface text-brand ring-4 ring-brand/10' : 'border-line bg-surface text-ink-soft hover:bg-paper'}`}>{p.name}</button>
          ))}
        </div>
      )}

      {!s ? <Spinner /> : (
        <>
          <div className="mb-6 flex gap-1 overflow-x-auto rounded-xl border border-line bg-surface p-1">
            {[['overview', 'Overview'], ['reviews', `Reviews · ${s.totals.verifiedReviews}`], ['deals', `Deals · ${s.deals.filter((d) => d.active).length}`], ['stats', 'Statistics']].map(([k, l]) => (
              <button key={k} onClick={() => setTab(k)} className={`flex-1 shrink-0 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold cursor-pointer ${tab === k ? 'bg-brand-soft text-brand' : 'text-ink-soft hover:bg-paper'}`}>{l}</button>
            ))}
          </div>

          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                <Kpi icon={ShieldCheck} label="Trust score" value={s.place.trustScore?.toFixed(1) ?? '—'} hint="from verified reviews" tone="bg-brand text-on-brand" />
                <Kpi icon={BadgeCheck} label="Check-ins" value={s.totals.checkins30d} hint="last 30 days" />
                <Kpi icon={Users} label="Unique guests" value={s.totals.guests30d} hint="last 30 days" />
                <Kpi icon={Star} label="Average rating" value={s.totals.avgRating ?? '—'} hint={`${s.totals.verifiedReviews} verified reviews`} tone="bg-amber-400/12 text-amber-300" />
                <Kpi icon={Repeat} label="Repeat guests" value={`${s.totals.repeatGuestsPct}%`} hint="visited 2+ times" tone="bg-sky-400/12 text-sky-300" />
                <Kpi icon={PenLine} label="Review rate" value={`${s.totals.reviewRatePct}%`} hint="check-ins → reviews" tone="bg-violet-400/12 text-violet-300" />
              </div>
              <div className="card p-6">
                <div className="mb-4 flex items-center justify-between">
                  <div><div className="font-semibold">Check-ins by day</div><div className="text-xs text-muted">Live-QR check-ins at your reception, last 30 days</div></div>
                  <div className="flex items-center gap-4 text-xs text-muted"><span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-brand" /> Check-ins</span><span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-amber-400" /> Reviews</span></div>
                </div>
                <div className="h-72">
                  <ResponsiveContainer>
                    <AreaChart data={s.daily} margin={{ left: -20, right: 8 }}>
                      <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3DD6E6" stopOpacity=".3" /><stop offset="1" stopColor="#3DD6E6" stopOpacity="0" /></linearGradient></defs>
                      <CartesianGrid stroke="#213E53" vertical={false} />
                      <XAxis dataKey="day" tickFormatter={(d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} tick={{ fontSize: 11, fill: '#7D96A2' }} interval={4} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: '#7D96A2' }} axisLine={false} tickLine={false} allowDecimals={false} />
                      <Tooltip labelFormatter={(d) => fmtDate(d)} contentStyle={{ borderRadius: 12, border: '1px solid #213E53', background: '#112737', color: '#EAF3F6', fontSize: 12 }} />
                      <Area type="monotone" dataKey="checkins" name="Check-ins" stroke="#3DD6E6" strokeWidth={2} fill="url(#g)" />
                      <Area type="monotone" dataKey="reviews" name="Reviews" stroke="#FFA24C" strokeWidth={2} fill="transparent" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="card p-6">
                  <div className="font-semibold">Latest reviews</div>
                  <div className="mt-3 divide-y divide-line">
                    {s.reviews.slice(0, 4).map((r) => (
                      <div key={r.id} className="py-3 text-sm"><div className="flex items-center gap-2"><Stars value={r.rating} size={12} /><b>{r.author}</b><span className="text-xs text-muted">{timeAgo(r.createdAt)}</span></div><p className="mt-1 line-clamp-2 text-ink-soft">{r.text}</p></div>
                    ))}
                  </div>
                  <button onClick={() => setTab('reviews')} className="mt-2 text-sm font-semibold text-brand cursor-pointer">See all reviews</button>
                </div>
                <div className="card p-6">
                  <div className="font-semibold">Your Verified status</div>
                  <div className="mt-4 flex items-center gap-4 rounded-2xl bg-brand-soft p-4">
                    <BadgeCheck size={32} className="text-brand" />
                    <div className="text-sm"><b>Verified place</b><br /><span className="text-ink-soft">The badge is shown on your page and in search. Guests check in with the kiosk at your reception.</span></div>
                  </div>
                  <ul className="mt-4 space-y-2 text-sm text-ink-soft">
                    <li>• {s.place.live24h.count} “Today on site” updates in the last 24 hours</li>
                    <li>• {s.place.oldReviewsFlagged} of {s.place.oldReviews} old imported reviews flagged by AI (not counted)</li>
                    <li>• Kiosk code rotates every 5 seconds, generated only by the 1True server</li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {tab === 'reviews' && (
            <div className="space-y-3">
              <p className="text-sm text-muted">Only guests who checked in with your kiosk can review. You can reply, but you can’t hide or change a review.</p>
              {s.reviews.map((r) => <ReviewItem key={r.id} r={r} onReplied={stats.reload} />)}
            </div>
          )}

          {tab === 'deals' && (
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6">
              <div className="space-y-3">
                {s.deals.map((d) => (
                  <div key={d.id} className={`card flex items-center gap-4 p-5 ${d.active ? '' : 'opacity-60'}`}>
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-points-soft text-points"><Gift size={20} /></span>
                    <div className="flex-1">
                      <div className="font-semibold">{d.title}{d.percentOff ? ` · −${d.percentOff}%` : ''}</div>
                      <div className="text-sm text-ink-soft">{d.description}</div>
                      <div className="mt-1 text-xs text-muted">{d.pointsCost} points · until {fmtDate(d.validUntil)}</div>
                    </div>
                    <button onClick={async () => { await api(`/owner/deals/${d.id}`, { method: 'PATCH', body: { active: !d.active } }); stats.reload(); }} className="btn-ghost">{d.active ? 'Pause' : 'Activate'}</button>
                  </div>
                ))}
                {!s.deals.length && <div className="card p-8 text-center text-muted">No deals yet.</div>}
              </div>
              <DealForm slug={slug} onCreated={stats.reload} />
            </div>
          )}

          {tab === 'stats' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="card p-6">
                <div className="font-semibold">Busiest days of the week</div>
                <div className="text-xs text-muted">All check-ins, by weekday</div>
                <div className="mt-4 h-60">
                  <ResponsiveContainer>
                    <BarChart data={s.weekday.map((w) => ({ ...w, name: WEEKDAYS[w.wd] }))} margin={{ left: -20 }}>
                      <CartesianGrid stroke="#213E53" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#7D96A2' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: '#7D96A2' }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #213E53', background: '#112737', color: '#EAF3F6', fontSize: 12 }} cursor={{ fill: '#3DD6E612' }} />
                      <Bar dataKey="n" name="Check-ins" fill="#3DD6E6" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="card p-6">
                <div className="font-semibold">How guests see the crowd</div>
                <div className="text-xs text-muted">From “Today on site” reports</div>
                <div className="mt-6 space-y-4">
                  {s.crowd.map((c) => {
                    const total = s.crowd.reduce((a, b) => a + b.n, 0) || 1;
                    const color = { quiet: 'bg-emerald-500', moderate: 'bg-amber-400', busy: 'bg-rose-500' }[c.crowd];
                    return (
                      <div key={c.crowd}>
                        <div className="mb-1 flex justify-between text-sm"><span className="capitalize">{c.crowd}</span><span className="tabular-nums text-muted">{c.n} · {Math.round((c.n / total) * 100)}%</span></div>
                        <div className="h-2.5 overflow-hidden rounded-full bg-paper"><div className={`h-full rounded-full ${color}`} style={{ width: `${(c.n / total) * 100}%` }} /></div>
                      </div>
                    );
                  })}
                </div>
              </div>
              <div className="card p-6">
                <div className="font-semibold">Rating breakdown</div>
                <div className="mt-4 space-y-2">
                  {[5, 4, 3, 2, 1].map((r) => {
                    const n = s.reviews.filter((x) => x.rating === r).length;
                    const max = Math.max(1, ...[5, 4, 3, 2, 1].map((k) => s.reviews.filter((x) => x.rating === k).length));
                    return <div key={r} className="flex items-center gap-2 text-sm"><span className="w-4 text-muted">{r}★</span><div className="h-2.5 flex-1 overflow-hidden rounded-full bg-paper"><div className="h-full rounded-full bg-amber-400" style={{ width: `${(n / max) * 100}%` }} /></div><span className="w-6 text-right tabular-nums text-muted">{n}</span></div>;
                  })}
                </div>
                <p className="mt-3 text-xs text-muted">Last 40 verified reviews.</p>
              </div>
              <div className="card p-6">
                <div className="flex items-center gap-2 font-semibold"><ScanSearch size={18} className="text-brand" /> Protection from fake reviews</div>
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-xl bg-paper p-4"><div className="text-2xl font-bold">{s.place.oldReviews}</div><div className="text-xs text-muted">old reviews imported from maps & Telegram</div></div>
                  <div className="rounded-xl bg-flag-soft p-4"><div className="text-2xl font-bold text-flag">{s.place.oldReviewsFlagged}</div><div className="text-xs text-rose-300/80">flagged by AI as suspicious</div></div>
                </div>
                <p className="mt-3 text-sm text-ink-soft">None of the old reviews count in your trust score — positive or negative. Competitors can’t post fake one-star reviews, because reviewing needs a check-in at your kiosk.</p>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
