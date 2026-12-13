import { Link } from 'react-router-dom';
import { BadgeCheck, Camera, Clock, Coins, MapPin, Scale, Star } from 'lucide-react';
import { useApi } from '../lib/api';
import { fmtDate, mmss, timeAgo } from '../lib/format';
import { Avatar, ErrorBox, Spinner, Stars } from '../components/ui';

export default function Me() {
  const { data: me, error } = useApi('/me');
  if (error) return <div className="mx-auto max-w-3xl px-6 py-16"><ErrorBox>{error}</ErrorBox></div>;
  if (!me) return <Spinner />;

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <div className="card flex items-center gap-6 p-6">
        <Avatar name={me.name} color={me.avatarColor} size={72} />
        <div className="flex-1">
          <h1 className="text-2xl font-bold">{me.name}</h1>
          <div className="mt-1 text-ink-soft">{me.city} · member since {fmtDate(me.memberSince)}</div>
        </div>
        <div className="grid grid-cols-4 gap-3">
          {[
            [Coins, me.points, 'Points', 'text-points bg-points-soft'],
            [BadgeCheck, me.visits.length, 'Verified visits', 'text-brand bg-brand-soft'],
            [Star, me.reviewsCount, 'Reviews', 'text-amber-600 bg-amber-50'],
            [Scale, `×${me.profileWeight.toFixed(2)}`, 'Profile weight', 'text-sky-700 bg-sky-50'],
          ].map(([Icon, v, l, cls]) => (
            <div key={l} className="w-32 rounded-2xl bg-paper p-3.5">
              <span className={`inline-flex h-8 w-8 items-center justify-center rounded-lg ${cls}`}><Icon size={16} /></span>
              <div className="mt-2 text-2xl font-bold tabular-nums">{v}</div>
              <div className="text-xs text-muted">{l}</div>
            </div>
          ))}
        </div>
      </div>
      <p className="mt-3 text-xs text-muted">Profile weight grows with every verified visit (up to ×2.5): your reviews count more in trust scores than reviews from brand-new accounts.</p>

      <div className="mt-8 grid grid-cols-[1fr_380px] gap-6">
        <section>
          <h2 className="mb-3 text-lg font-bold">Visit history</h2>
          <div className="space-y-3">
            {me.visits.map((v) => {
              const left = new Date(v.unlockAt).getTime() - Date.now();
              const fresh = Date.now() - new Date(v.checkedInAt).getTime() < 24 * 3600e3;
              return (
                <Link key={v.id} to={`/place/${v.place.slug}`} className="card flex items-center gap-4 p-4 hover:border-slate-300">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-soft text-brand"><MapPin size={20} /></span>
                  <div className="flex-1">
                    <div className="font-semibold">{v.place.name}</div>
                    <div className="text-xs text-muted">{v.place.area} · checked in {fmtDate(v.checkedInAt)}{v.locationMode === 'demo' ? ' · demo location' : ''}</div>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    {v.reviewId && <span className="flex items-center gap-1.5"><Stars value={v.reviewRating} /> reviewed</span>}
                    {v.liveReportId && <span className="chip bg-emerald-50 text-emerald-700"><Camera size={12} /> shared today</span>}
                    {!v.reviewId && left > 0 && <span className="chip bg-slate-100 text-slate-600"><Clock size={12} /> review in {mmss(left)}</span>}
                    {!v.reviewId && left <= 0 && <span className="chip bg-brand text-white">Write a review</span>}
                    {fresh && !v.liveReportId && left <= 0 && <span className="chip bg-emerald-50 text-emerald-700">Share today’s status</span>}
                  </div>
                </Link>
              );
            })}
            {!me.visits.length && <div className="card p-8 text-center text-muted">No visits yet. Check in at a place to start.</div>}
          </div>
        </section>
        <section>
          <h2 className="mb-3 text-lg font-bold">Points history</h2>
          <div className="card divide-y divide-line">
            {me.pointsLog.map((l) => (
              <div key={l.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <div className="min-w-0">
                  <div className="truncate font-medium">{l.reason}</div>
                  <div className="truncate text-xs text-muted">{l.place} · {timeAgo(l.createdAt)}</div>
                </div>
                <span className="font-semibold tabular-nums text-points">+{l.amount}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted">Points are the same for good and bad reviews and are added before you choose a rating. Use them on deals shown on place pages.</p>
        </section>
      </div>
    </div>
  );
}
