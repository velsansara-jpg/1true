import { Link } from 'react-router-dom';
import { BadgeCheck, Camera, Clock, Coins, MapPin, Scale, Star, Ticket, Users } from 'lucide-react';
import { useApi } from '../lib/api';
import { fmtDate, mmss, timeAgo } from '../lib/format';
import { Avatar, ErrorBox, Spinner, Stars } from '../components/ui';
import { LevelBar, MedalsGrid } from '../components/Medals';

export default function Me() {
  const { data: me, error } = useApi('/me');
  if (error) return <div className="mx-auto max-w-3xl px-6 py-16"><ErrorBox>{error}</ErrorBox></div>;
  if (!me) return <Spinner />;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6">
        <div className="card glow p-5 sm:p-7">
          <div className="flex items-center gap-6">
            <Avatar name={me.name} color={me.avatarColor} size={84} />
            <div className="flex-1">
              <h1 className="text-3xl font-bold">{me.name}</h1>
              <div className="mt-1 text-ink-soft">{me.city}, on 1True since {fmtDate(me.memberSince)}</div>
              <div className="mt-3 flex gap-5 text-sm">
                <Link to="/feed" className="hover:text-brand"><b className="text-ink">{me.followers}</b> <span className="text-muted">followers</span></Link>
                <Link to="/feed" className="hover:text-brand"><b className="text-ink">{me.following}</b> <span className="text-muted">following</span></Link>
              </div>
            </div>
          </div>
          <div className="mt-6"><LevelBar level={me.level} /></div>
          <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              [Coins, me.points, 'Points', 'text-points bg-points-soft'],
              [BadgeCheck, me.visits.length, 'Verified visits', 'text-brand bg-brand-soft'],
              [Star, me.reviewsCount, 'Reviews', 'text-amber-300 bg-amber-400/12'],
              [Scale, `×${me.profileWeight.toFixed(2)}`, 'Profile weight', 'text-violet-300 bg-violet-400/12'],
            ].map(([Icon, v, l, cls]) => (
              <div key={l} className="rounded-2xl bg-surface-2 p-4">
                <span className={`inline-flex h-8 w-8 items-center justify-center rounded-lg ${cls}`}><Icon size={16} /></span>
                <div className="mt-2 font-display text-2xl font-bold tabular-nums">{v}</div>
                <div className="text-xs text-muted">{l}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-4">
          {me.pass ? (
            <Link to="/pass" className="relative overflow-hidden rounded-3xl p-6 text-[#08121a]" style={{ background: `linear-gradient(135deg, ${me.pass.colors[0]} 0%, ${me.pass.colors[1]} 100%)` }}>
              <div className="font-display text-sm font-bold opacity-80">My 1True Pass</div>
              <div className="mt-1 font-display text-3xl font-extrabold">{me.pass.visitsLeft} of {me.pass.visitsTotal} visits left</div>
              <div className="mt-6 h-1.5 overflow-hidden rounded-full bg-[#08121a]/20"><div className="h-full rounded-full bg-[#08121a]" style={{ width: `${(me.pass.visitsLeft / me.pass.visitsTotal) * 100}%` }} /></div>
              <div className="mt-2 text-sm font-medium opacity-80">{me.pass.planTitle}, valid {me.pass.daysLeft} more days</div>
            </Link>
          ) : (
            <Link to="/pass" className="card flex items-center gap-4 p-5 transition-colors hover:border-brand/50">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-brand"><Ticket size={22} /></span>
              <div><div className="font-semibold">Get 1True Pass</div><div className="text-sm text-muted">Member prices at partner places</div></div>
            </Link>
          )}
          <Link to="/feed" className="card flex items-center gap-4 p-5 transition-colors hover:border-brand/50">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-400/12 text-violet-300"><Users size={22} /></span>
            <div><div className="font-semibold">Friends</div><div className="text-sm text-muted">See where they went this month</div></div>
          </Link>
          <Link to="/saved" className="card flex items-center gap-4 p-5 transition-colors hover:border-brand/50">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-points-soft text-points"><MapPin size={22} /></span>
            <div><div className="font-semibold">Saved and trips</div><div className="text-sm text-muted">Plan the next weekend</div></div>
          </Link>
        </div>
      </div>

      <div className="card mt-6 p-5 sm:p-7"><MedalsGrid medals={me.medals} /></div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6">
        <section>
          <h2 className="mb-3 text-xl font-bold">Visit history</h2>
          <div className="space-y-3">
            {me.visits.map((v) => {
              const left = new Date(v.unlockAt).getTime() - Date.now();
              const fresh = Date.now() - new Date(v.checkedInAt).getTime() < 24 * 3600e3;
              return (
                <Link key={v.id} to={`/place/${v.place.slug}`} className="card flex flex-wrap items-center gap-4 p-4 transition-colors hover:border-brand/40">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-soft text-brand"><MapPin size={20} /></span>
                  <div className="flex-1">
                    <div className="font-semibold">{v.place.name}</div>
                    <div className="text-xs text-muted">{v.place.area}, checked in {fmtDate(v.checkedInAt)}{v.locationMode === 'demo' ? ', demo location' : ''}</div>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    {v.reviewId && <span className="flex items-center gap-1.5"><Stars value={v.reviewRating} /> reviewed</span>}
                    {v.liveReportId && <span className="chip bg-emerald-400/12 text-emerald-300"><Camera size={12} /> shared today</span>}
                    {!v.reviewId && left > 0 && <span className="chip bg-surface-2 text-ink-soft"><Clock size={12} /> review in {mmss(left)}</span>}
                    {!v.reviewId && left <= 0 && <span className="chip bg-brand text-on-brand">Write a review</span>}
                    {fresh && !v.liveReportId && left <= 0 && <span className="chip bg-emerald-400/12 text-emerald-300">Share today’s status</span>}
                  </div>
                </Link>
              );
            })}
            {!me.visits.length && <div className="card p-8 text-center text-muted">No visits yet. Check in at a place to start.</div>}
          </div>
        </section>
        <section>
          <h2 className="mb-3 text-xl font-bold">Points history</h2>
          <div className="card divide-y divide-line">
            {me.pointsLog.map((l) => (
              <div key={l.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <div className="min-w-0"><div className="truncate font-medium">{l.reason}</div><div className="truncate text-xs text-muted">{l.place}, {timeAgo(l.createdAt)}</div></div>
                <span className="font-semibold tabular-nums text-points">+{l.amount}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted">Points are the same for good and bad reviews and are added before you choose a rating.</p>
        </section>
      </div>
    </div>
  );
}
