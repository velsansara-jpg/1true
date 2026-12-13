import { Link, useParams } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import { useApi, useAuth } from '../lib/api';
import { fmtDate } from '../lib/format';
import { Avatar, ErrorBox, Spinner, Stars, QrVerified } from '../components/ui';
import FollowButton from '../components/FollowButton';
import { LevelBar, MedalsGrid } from '../components/Medals';

export default function UserProfile() {
  const { id } = useParams();
  const { user } = useAuth();
  const { data: u, error, reload } = useApi(`/users/${id}`, [user?.id]);
  if (error) return <div className="mx-auto max-w-3xl px-6 py-16"><ErrorBox>{error}</ErrorBox></div>;
  if (!u) return <Spinner />;
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="card glow flex flex-wrap items-center gap-6 p-5 sm:p-7">
        <Avatar name={u.name} color={u.avatarColor} size={88} />
        <div className="flex-1">
          <h1 className="text-3xl font-bold">{u.name}</h1>
          <div className="mt-1 text-ink-soft">{u.city}, on 1True since {fmtDate(u.memberSince)}</div>
          <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <span><b className="text-lg text-ink">{u.followers}</b> <span className="text-muted">followers</span></span>
            <span><b className="text-lg text-ink">{u.following}</b> <span className="text-muted">following</span></span>
            <span><b className="text-lg text-ink">{u.visits}</b> <span className="text-muted">verified visits</span></span>
            <span><b className="text-lg text-ink">{u.reviewsCount}</b> <span className="text-muted">reviews</span></span>
          </div>
        </div>
        {user?.role === 'visitor' && !u.isMe && <FollowButton userId={u.id} initial={u.isFollowing} onChange={reload} />}
        {u.isMe && <Link to="/me" className="btn-ghost">This is you</Link>}
      </div>
      <div className="mt-4 card p-5"><LevelBar level={u.level} /></div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-8">
        <div className="space-y-8">
          <div className="card p-6"><MedalsGrid medals={u.medals} size={76} /></div>
          <section>
            <h2 className="mb-3 text-xl font-bold">Latest reviews</h2>
            <div className="space-y-3">
              {u.reviews.map((r) => (
                <div key={r.id} className="card p-5">
                  <div className="flex items-center gap-2">
                    <Link to={`/place/${r.place.slug}`} className="font-semibold hover:text-brand">{r.place.name}</Link>
                    <QrVerified />
                    <span className="ml-auto"><Stars value={r.rating} /></span>
                  </div>
                  <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">{r.text}</p>
                  <div className="mt-2 text-xs text-muted">{r.place.area}, {fmtDate(r.createdAt)}</div>
                </div>
              ))}
              {!u.reviews.length && <div className="card p-8 text-center text-muted">No reviews yet.</div>}
            </div>
          </section>
        </div>
        <aside className="card h-fit p-5">
          <div className="font-semibold">Most visited</div>
          <div className="mt-3 space-y-1">
            {u.places.map((p) => (
              <Link key={p.slug} to={`/place/${p.slug}`} className="flex items-center gap-3 rounded-xl px-2 py-2 text-sm hover:bg-surface-2">
                <MapPin size={15} className="text-brand" /><span className="flex-1">{p.name}</span><span className="text-muted">{p.n}×</span>
              </Link>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
