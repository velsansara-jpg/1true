import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle, ArrowLeft, BadgeCheck, Camera, CheckCircle2, CircleSlash, Clock, Gift, Heart, Info, MapPin, Plus, QrCode, ScanSearch, Sparkles, Ticket, Timer, Users,
} from 'lucide-react';
import { api, useApi, useAuth, asset } from '../lib/api';
import { CROWD, ROAD, SOURCE_LABEL, TYPE_LABEL, WATER, fmtDate, fmtUZS, mmss, timeAgo } from '../lib/format';
import { Avatar, ErrorBox, Modal, QrVerified, Segmented, Spinner, StatusChips, Stars, TrustScore, ProofStamp } from '../components/ui';
import Cover from '../components/Cover';
import MapView from '../components/MapView';

function useNow(ms = 1000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t); }, [ms]);
  return now;
}

// ---------- save + add to trip ----------
function SaveActions({ place, onChange }) {
  const [open, setOpen] = useState(false);
  const [trips, setTrips] = useState(null);
  const [msg, setMsg] = useState(null);
  async function fav() {
    await api(`/favorites/${place.slug}`, { method: place.isFavorite ? 'DELETE' : 'POST' }); onChange();
  }
  async function openTrips() { setOpen(!open); if (!trips) setTrips(await api('/trips')); }
  async function addTo(t) {
    await api(`/trips/${t.id}/places`, { method: 'POST', body: { slug: place.slug } });
    if (!place.isFavorite) await api(`/favorites/${place.slug}`, { method: 'POST' });
    setMsg(`Added to “${t.name}”`); setOpen(false); onChange();
  }
  return (
    <div className="relative flex flex-col items-start gap-2 lg:items-end">
      <div className="flex gap-2">
        <button onClick={fav} className={`btn-ghost ${place.isFavorite ? '!text-flag' : ''}`} aria-pressed={place.isFavorite}>
          <Heart size={16} className={place.isFavorite ? 'fill-current' : ''} /> {place.isFavorite ? 'Saved' : 'Save'}
        </button>
        <button onClick={openTrips} className="btn-ghost"><Plus size={16} /> Add to trip</button>
      </div>
      {open && (
        <div className="absolute left-0 top-12 z-20 w-64 lg:left-auto lg:right-0 rounded-2xl border border-line bg-surface-2 p-2 shadow-2xl">
          {(trips || []).map((t) => <button key={t.id} onClick={() => addTo(t)} className="block w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-surface cursor-pointer">{t.name}</button>)}
          {trips && !trips.length && <p className="px-3 py-2 text-sm text-muted">No trips yet.</p>}
          <Link to="/saved" className="block rounded-xl px-3 py-2 text-sm font-semibold text-brand hover:bg-surface">Plan a new trip</Link>
        </div>
      )}
      {msg && <span className="text-xs text-brand">{msg}</span>}
    </div>
  );
}

// ---------- my visit banner ----------
function VisitBanner({ visit, demoMode, onChange, onReview, onLive }) {
  const now = useNow();
  const fresh = now - new Date(visit.checkedInAt).getTime() < 24 * 3600e3;
  if (!fresh && visit.reviewId) return null;
  const left = new Date(visit.unlockAt).getTime() - now;
  const unlocked = left <= 0;
  async function skip() { await api(`/visits/${visit.id}/skip-wait`, { method: 'POST' }); onChange(); }
  return (
    <div className="card mb-6 flex flex-wrap items-center gap-4 border-brand/30 bg-brand-soft/60 p-5 sm:gap-5">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand text-on-brand"><CheckCircle2 size={24} /></span>
      <div className="flex-1">
        <div className="font-semibold">Your visit is verified · checked in {timeAgo(visit.checkedInAt)}{visit.locationMode === 'demo' && <span className="chip ml-2 bg-amber-400/15 text-amber-300">demo location</span>}</div>
        <div className="mt-0.5 text-sm text-ink-soft">
          {unlocked
            ? (visit.reviewId ? `You left a ${visit.reviewRating}★ review. Thank you!` : 'You can now write a review and share what it’s like today.')
            : <>Review and “Today on site” unlock after 20 minutes on site — <b className="tabular-nums">{mmss(left)}</b> left.</>}
        </div>
      </div>
      {!unlocked && demoMode && <button onClick={skip} className="btn-ghost"><Timer size={16} /> Skip wait (demo only)</button>}
      {unlocked && fresh && !visit.liveReportId && <button onClick={onLive} className="btn-ghost"><Camera size={16} /> Share today’s status</button>}
      {unlocked && !visit.reviewId && <button onClick={onReview} className="btn-primary"><Sparkles size={16} /> Write a review</button>}
    </div>
  );
}

// ---------- review flow: points first, rating second ----------
function ReviewModal({ visit, placeName, open, onClose, onDone }) {
  const [step, setStep] = useState('points');
  const [points, setPoints] = useState(null);
  const [rating, setRating] = useState(0);
  const [text, setText] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setStep('points'); setRating(0); setText(''); setError(null);
    api(`/visits/${visit.id}/review/start`, { method: 'POST' }).then((r) => setPoints(r.pointsAdded)).catch((e) => setError(e.message));
  }, [open, visit.id]);

  async function submit() {
    setBusy(true); setError(null);
    try { await api(`/visits/${visit.id}/review`, { method: 'POST', body: { rating, text } }); onDone(); onClose(); }
    catch (e) { setError(e.message); } finally { setBusy(false); }
  }

  return (
    <Modal open={open} onClose={onClose} title={step === 'points' ? 'Thanks for visiting!' : `Your review of ${placeName}`}>
      {step === 'points' ? (
        <div className="text-center">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-points-soft text-3xl font-extrabold text-points animate-pop">+{points ?? 50}</div>
          <p className="mt-4 font-semibold">{points === 0 ? 'Points for this review were already added.' : 'Points are already in your account.'}</p>
          <p className="mx-auto mt-2 max-w-sm text-sm text-ink-soft">You get the same points for any review — good or bad. Please just tell other families what it was really like.</p>
          <ErrorBox>{error}</ErrorBox>
          <button onClick={() => setStep('write')} disabled={points == null && !error} className="btn-primary mt-6 w-full">Continue to review</button>
        </div>
      ) : (
        <div className="space-y-4">
          <div>
            <div className="label mb-2">Your rating</div>
            <Stars value={rating} size={30} onChange={setRating} />
          </div>
          <div>
            <div className="label mb-2">What was it really like?</div>
            <textarea className="input min-h-28" placeholder="Room, pool, water, staff, crowd, prices — the details help others most." value={text} onChange={(e) => setText(e.target.value)} />
          </div>
          <ErrorBox>{error}</ErrorBox>
          <button onClick={submit} disabled={!rating || text.trim().length < 10 || busy} className="btn-primary w-full">Publish verified review</button>
        </div>
      )}
    </Modal>
  );
}

function resizeImage(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 1280 / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      resolve(c.toDataURL('image/jpeg', 0.82));
      URL.revokeObjectURL(img.src);
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}

function LiveModal({ visit, open, onClose, onDone }) {
  const [crowd, setCrowd] = useState('');
  const [water, setWater] = useState('none');
  const [road, setRoad] = useState('');
  const [note, setNote] = useState('');
  const [photo, setPhoto] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  async function submit() {
    setBusy(true); setError(null);
    try { await api(`/visits/${visit.id}/live`, { method: 'POST', body: { crowd, water, road, note, photo } }); onDone(); onClose(); }
    catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  return (
    <Modal open={open} onClose={onClose} title="What’s it like here today?" width={560}>
      <div className="space-y-5">
        <div><div className="label mb-2">Crowd</div><Segmented value={crowd} onChange={setCrowd} options={Object.entries(CROWD).map(([value, c]) => ({ value, label: c.label, dot: c.dot }))} /></div>
        <div><div className="label mb-2">Water or pool</div><Segmented value={water} onChange={setWater} options={[...Object.entries(WATER).filter(([, w]) => w).map(([value, w]) => ({ value, label: w.label, icon: w.icon })), { value: 'none', label: 'Not relevant' }]} /></div>
        <div><div className="label mb-2">Road</div><Segmented value={road} onChange={setRoad} options={Object.entries(ROAD).map(([value, r]) => ({ value, label: r.label, icon: r.icon }))} /></div>
        <div><div className="label mb-2">Short note (optional)</div><input className="input" maxLength={300} placeholder="e.g. Pool open, almost empty before 11" value={note} onChange={(e) => setNote(e.target.value)} /></div>
        <div>
          <div className="label mb-2">Photo from today (optional)</div>
          <div className="flex items-center gap-3">
            <label className="btn-ghost"><Camera size={16} /> {photo ? 'Change photo' : 'Add photo'}
              <input type="file" accept="image/*" className="hidden" onChange={async (e) => e.target.files[0] && setPhoto(await resizeImage(e.target.files[0]))} />
            </label>
            {photo && <img src={photo} alt="" className="h-14 w-20 rounded-lg object-cover" />}
          </div>
        </div>
        <ErrorBox>{error}</ErrorBox>
        <button onClick={submit} disabled={!crowd || !road || busy} className="btn-primary w-full">Share with other families · +20 points</button>
      </div>
    </Modal>
  );
}

// ---------- tabs ----------
function VerifiedReviews({ reviews }) {
  const [shown, setShown] = useState(8);
  if (!reviews.length) return <div className="card p-10 text-center text-muted">No verified reviews yet.</div>;
  return (
    <div className="space-y-3">
      {reviews.slice(0, shown).map((r) => (
        <div key={r.id} className="card p-5">
          <div className="flex items-start gap-3">
            <Avatar name={r.author} color={r.avatarColor} />
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold">{r.author}</span>
                <QrVerified />
                <span className="text-xs text-muted">{r.authorVisits} verified visit{r.authorVisits === 1 ? '' : 's'}, weight ×{r.weight}</span>
              </div>
              <div className="mt-1 flex items-center gap-2"><Stars value={r.rating} /><span className="text-xs text-muted">{fmtDate(r.createdAt)}</span></div>
              <p className="mt-2 max-w-[68ch] text-[15px] leading-relaxed text-ink-soft">{r.text}</p>
              <div className="mt-3"><ProofStamp proof={r.proof} /></div>
              {r.ownerReply && <div className="mt-3 rounded-xl bg-paper px-4 py-3 text-sm"><b>Reply from the place:</b> {r.ownerReply}</div>}
            </div>
          </div>
        </div>
      ))}
      {shown < reviews.length && (
        <button onClick={() => setShown(shown + 10)} className="btn-ghost w-full">Show more reviews · {reviews.length - shown} left</button>
      )}
    </div>
  );
}

function LiveTab({ live, isVerified }) {
  if (!isVerified) return <div className="card p-10 text-center text-muted">This place is not connected to 1True, so nobody can share a verified status from here.</div>;
  if (!live.length) return <div className="card p-10 text-center text-muted">No updates in the last 24 hours. Be the first to check in!</div>;
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {live.map((l) => (
        <div key={l.id} className="card overflow-hidden">
          {l.photo && <div className="relative"><img src={asset(l.photo)} alt="" className="h-44 w-full object-cover" />{l.photo.startsWith('/scenes/') && <span className="absolute bottom-2 right-2 rounded bg-black/40 px-1.5 py-0.5 text-[10px] text-white">demo photo</span>}</div>}
          <div className="p-4">
            <StatusChips crowd={l.crowd} water={l.water} road={l.road} />
            {l.note && <p className="mt-2.5 text-sm text-ink-soft">“{l.note}”</p>}
            <div className="mt-3 flex items-center gap-2 text-xs text-muted"><Avatar name={l.author} color={l.avatarColor} size={20} /> {l.author} · checked in · {timeAgo(l.createdAt)}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

function AiTab({ reviews }) {
  if (!reviews.length) return <div className="card p-10 text-center text-muted">No old reviews imported for this place.</div>;
  const flagged = reviews.filter((r) => r.aiFlagged).length;
  return (
    <div>
      <div className="card mb-4 flex gap-3 bg-surface p-4 text-sm text-ink-soft">
        <ScanSearch className="shrink-0 text-brand" size={20} />
        <div>These reviews were posted on maps and in Telegram <b>before</b> QR verification, so we can’t know if the author visited. Our AI check looked at {reviews.length} of them and found <b className="text-flag">{flagged} suspicious</b>. None of them count in the trust score.</div>
      </div>
      <div className="space-y-3">
        {reviews.map((r) => (
          <div key={r.id} className={`card p-5 ${r.aiFlagged ? 'border-rose-400/30' : ''}`}>
            <div className="flex items-center gap-2">
              <span className="font-semibold">{r.author}</span>
              <span className="text-xs text-muted">· {SOURCE_LABEL[r.source]} · {fmtDate(r.createdAt)}</span>
              <span className="ml-auto">
                {r.aiFlagged
                  ? <span className="chip bg-flag-soft text-flag"><AlertTriangle size={12} /> Suspicious · {Math.round(r.aiScore * 100)}%</span>
                  : <span className="chip bg-surface-2 text-ink-soft"><CircleSlash size={12} /> Not verified · looks genuine</span>}
              </span>
            </div>
            <div className="mt-1"><Stars value={r.rating} /></div>
            <p className="mt-2 text-[15px] text-ink-soft">{r.text}</p>
            {r.aiFlagged && (
              <div className="mt-3 rounded-xl bg-flag-soft/60 px-4 py-3">
                <div className="mb-1 text-xs font-semibold uppercase tracking-wider text-flag">Why AI flagged it</div>
                <ul className="space-y-1 text-sm text-rose-300">{r.aiReasons.map((x) => <li key={x}>• {x}</li>)}</ul>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function DealsTab({ deals, isVerified }) {
  if (!isVerified || !deals.length) return <div className="card p-10 text-center text-muted">No deals from this place right now.</div>;
  return (
    <div>
      <div className="mb-4 flex items-center gap-2 text-sm text-muted"><Info size={14} /> Deals come from the place itself. They are shown separately and never affect reviews or the trust score.</div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {deals.map((d) => (
          <div key={d.id} className="card flex gap-4 p-5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-points-soft text-points"><Gift size={20} /></span>
            <div>
              <div className="font-semibold">{d.title}{d.percentOff ? ` · −${d.percentOff}%` : ''}</div>
              <p className="mt-1 text-sm text-ink-soft">{d.description}</p>
              <div className="mt-2 text-xs text-muted">{d.pointsCost ? <b className="text-points">{d.pointsCost} points</b> : 'Free for 1True guests'} · until {fmtDate(d.validUntil)}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Place() {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const { user } = useAuth();
  const [tab, setTab] = useState(params.get('tab') || 'reviews');
  const [modal, setModal] = useState(null);
  const place = useApi(`/places/${slug}`, [user?.id]);
  const reviews = useApi(`/places/${slug}/reviews`);
  const live = useApi(`/places/${slug}/live`);
  const deals = useApi(`/places/${slug}/deals`);
  const config = useApi('/config');

  if (place.error) return <div className="mx-auto max-w-3xl px-6 py-16"><ErrorBox>{place.error}</ErrorBox></div>;
  if (!place.data) return <Spinner />;
  const p = place.data;
  const reload = () => { place.reload(); reviews.reload(); live.reload(); };

  const TABS = [
    ['reviews', 'Verified reviews', reviews.data?.verified.length],
    ['live', 'Fresh in 24 hours', live.data?.length],
    ['ai', 'AI check of old reviews', reviews.data?.imported.filter((r) => r.aiFlagged).length],
    ['deals', 'Deals', deals.data?.length],
  ];
  const maxDist = Math.max(1, ...(p.ratingDistribution || []).map((d) => d.count));

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <Link to="/explore" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"><ArrowLeft size={15} /> All places</Link>

      {/* hero */}
      <div className="card mb-6 overflow-hidden">
        <Cover hue={p.cover} type={p.type} className={`h-36 sm:h-56 ${p.isVerified ? '' : 'grayscale-[60%]'}`} label="Illustration" />
        <div className="flex flex-col items-start gap-6 p-5 sm:p-6 lg:flex-row">
          <div className="flex-1">
            <div className="flex items-center gap-2">
              {p.isVerified
                ? <span className="chip bg-brand-soft text-brand"><BadgeCheck size={12} /> Verified place · live QR at reception</span>
                : <span className="chip bg-surface-2 text-ink-soft"><CircleSlash size={12} /> Not verified · not connected to 1True</span>}
              <span className="chip bg-surface-2 text-ink-soft">{TYPE_LABEL[p.type]}</span>
            </div>
            <h1 className="mt-3 text-3xl font-bold tracking-tight">{p.name}</h1>
            <div className="mt-1 flex items-center gap-1 text-ink-soft"><MapPin size={15} /> {p.area} · {p.district} district, Tashkent region</div>
            <p className="mt-3 max-w-2xl text-ink-soft">{p.description}</p>
            <div className="mt-4 flex flex-wrap gap-1.5">{p.amenities.map((a) => <span key={a} className="chip bg-surface-2 text-ink-soft">{a}</span>)}</div>
            <div className="mt-5 flex flex-wrap items-center gap-4">
              {p.passPercent && <Link to="/pass" className="chip bg-points-soft !px-3 !py-1.5 !text-sm text-points"><Ticket size={14} /> −{p.passPercent}% with 1True Pass</Link>}
              {p.friendsVisited?.length > 0 && (
                <span className="flex items-center gap-2 text-sm text-ink-soft">
                  <span className="flex -space-x-2">{p.friendsVisited.slice(0, 4).map((f) => <Link key={f.id} to={`/u/${f.id}`} className="rounded-full ring-2 ring-surface"><Avatar name={f.name} color={f.avatarColor} size={26} /></Link>)}</span>
                  {p.friendsVisited.length === 1 ? `${p.friendsVisited[0].name} has been here` : `${p.friendsVisited[0].name} and ${p.friendsVisited.length - 1} more friends have been here`}
                </span>
              )}
            </div>
          </div>
          <div className="flex w-full flex-row flex-wrap items-center gap-3 lg:w-auto lg:flex-col lg:items-end">
            <TrustScore score={p.trustScore} size="lg" />
            {p.isVerified && <div className="text-right text-xs text-muted">{p.verifiedReviews} QR-verified reviews</div>}
            <div className="text-right text-sm">from <b>{fmtUZS(p.priceFrom)}</b></div>
            {p.isVerified && (!user || user.role === 'visitor') && !(p.myLastVisit && Date.now() - new Date(p.myLastVisit.checkedInAt).getTime() < 12 * 3600e3) && (
              <Link to={`/check-in?place=${p.slug}`} className="btn-primary"><QrCode size={16} /> I’m here — check in</Link>
            )}
            {p.isMine && <Link to="/dashboard" className="btn-ghost">Open my dashboard</Link>}
            {user?.role === 'visitor' && <SaveActions place={p} onChange={place.reload} />}
          </div>
        </div>
      </div>

      {p.myLastVisit && <VisitBanner visit={p.myLastVisit} demoMode={config.data?.demoMode} onChange={place.reload} onReview={() => setModal('review')} onLive={() => setModal('live')} />}

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6">
        <div>
          <div className="mb-4 flex gap-1 overflow-x-auto rounded-xl border border-line bg-surface p-1">
            {TABS.map(([k, label, n]) => (
              <button key={k} onClick={() => setTab(k)}
                className={`flex flex-1 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold transition-colors cursor-pointer ${tab === k ? (k === 'ai' ? 'bg-flag-soft text-flag' : 'bg-brand-soft text-brand') : 'text-ink-soft hover:bg-paper'}`}>
                {k === 'live' && <span className="h-2 w-2 rounded-full bg-emerald-500" />}{label}{n != null && <span className="rounded-md bg-white/70 px-1.5 text-xs">{n}</span>}
              </button>
            ))}
          </div>
          {tab === 'reviews' && (reviews.data ? (p.isVerified ? <VerifiedReviews reviews={reviews.data.verified} /> : <div className="card p-10 text-center text-muted">This place isn’t connected to 1True, so it has no verified reviews. See the <button onClick={() => setTab('ai')} className="font-semibold text-brand cursor-pointer">AI check of old reviews</button>.</div>) : <Spinner />)}
          {tab === 'live' && (live.data ? <LiveTab live={live.data} isVerified={p.isVerified} /> : <Spinner />)}
          {tab === 'ai' && (reviews.data ? <AiTab reviews={reviews.data.imported} /> : <Spinner />)}
          {tab === 'deals' && (deals.data ? <DealsTab deals={deals.data} isVerified={p.isVerified} /> : <Spinner />)}
        </div>

        <aside className="space-y-4">
          <div className="card p-5">
            <div className="label mb-3">How this score is made</div>
            {p.isVerified ? (
              <>
                <div className="space-y-1.5">
                  {p.ratingDistribution.map((d) => (
                    <div key={d.rating} className="flex items-center gap-2 text-xs">
                      <span className="w-3 text-muted">{d.rating}</span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-paper"><div className="h-full rounded-full bg-amber-400" style={{ width: `${(d.count / maxDist) * 100}%` }} /></div>
                      <span className="w-8 text-right tabular-nums text-muted">{d.count}</span>
                    </div>
                  ))}
                </div>
                <ul className="mt-4 space-y-2 text-xs text-ink-soft">
                  <li className="flex gap-2"><BadgeCheck size={14} className="shrink-0 text-brand" /> Only reviews after a live-QR check-in count</li>
                  <li className="flex gap-2"><Users size={14} className="shrink-0 text-brand" /> Guests with more verified visits weigh more</li>
                  <li className="flex gap-2"><Clock size={14} className="shrink-0 text-brand" /> Reviews older than 6 months count half</li>
                  <li className="flex gap-2"><ScanSearch size={14} className="shrink-0 text-brand" /> Old unverified reviews never count</li>
                </ul>
              </>
            ) : (
              <p className="text-sm text-ink-soft">No trust score: the place has no reception QR, so no review here can be verified. Average of old unverified reviews: <b>{p.oldReviewsAvg ?? '—'}</b> ({p.oldReviewsFlagged} of {p.oldReviews} look suspicious).</p>
            )}
          </div>
          <div className="card overflow-hidden"><MapView places={[p]} height="220px" zoomControl={false} /></div>
          {p.isVerified && <div className="card p-5 text-sm"><div className="label mb-2">Last 7 days</div><b className="text-2xl">{p.checkins7d}</b> <span className="text-ink-soft">verified check-ins</span></div>}
        </aside>
      </div>

      {p.myLastVisit && <ReviewModal visit={p.myLastVisit} placeName={p.name} open={modal === 'review'} onClose={() => setModal(null)} onDone={reload} />}
      {p.myLastVisit && <LiveModal visit={p.myLastVisit} open={modal === 'live'} onClose={() => setModal(null)} onDone={() => { reload(); setTab('live'); }} />}
    </div>
  );
}
