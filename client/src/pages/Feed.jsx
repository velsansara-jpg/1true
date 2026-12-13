import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Camera, MapPin, Search, Trophy } from 'lucide-react';
import { useApi, asset } from '../lib/api';
import { timeAgo } from '../lib/format';
import { Avatar, ErrorBox, Spinner, Stars, StatusChips } from '../components/ui';
import Cover from '../components/Cover';
import FollowButton from '../components/FollowButton';

function FeedItem({ it }) {
  const verb = { review: 'reviewed', live: 'shared today’s status at', checkin: 'checked in at' }[it.type];
  return (
    <article className="card overflow-hidden">
      <div className="flex items-center gap-3 px-5 pt-5">
        <Link to={`/u/${it.user.id}`}><Avatar name={it.user.name} color={it.user.avatarColor} size={40} /></Link>
        <div className="min-w-0 flex-1 text-sm">
          <Link to={`/u/${it.user.id}`} className="font-semibold text-ink hover:text-brand">{it.user.name}</Link>
          <span className="text-ink-soft"> {verb} </span>
          <Link to={`/place/${it.place.slug}`} className="font-semibold text-ink hover:text-brand">{it.place.name}</Link>
          <div className="text-xs text-muted">{it.place.area}, {timeAgo(it.createdAt)}</div>
        </div>
        {it.type === 'review' && <Stars value={it.rating} />}
      </div>
      {it.type === 'review' && <p className="px-5 pb-5 pt-3 text-[15px] leading-relaxed text-ink-soft">{it.text}</p>}
      {it.type === 'live' && (
        <div className="px-5 pb-5 pt-3">
          <StatusChips crowd={it.crowd} water={it.water} road={it.road} />
          {it.text && <p className="mt-2 text-[15px] text-ink-soft">“{it.text}”</p>}
          {it.photo && <img src={asset(it.photo)} alt="" className="mt-3 h-52 w-full rounded-xl object-cover" />}
        </div>
      )}
      {it.type === 'checkin' && (
        <Link to={`/place/${it.place.slug}`} className="mx-5 mb-5 mt-3 flex items-center gap-3 overflow-hidden rounded-xl bg-surface-2">
          <Cover hue={it.place.cover} type={it.place.type} className="h-16 w-24 shrink-0" />
          <div className="text-sm"><div className="font-semibold">{it.place.name}</div><div className="flex items-center gap-1 text-xs text-muted"><MapPin size={12} /> Verified check-in with the live code</div></div>
        </Link>
      )}
    </article>
  );
}

export default function Feed() {
  const feed = useApi('/feed');
  const [q, setQ] = useState('');
  const people = useApi(`/people?q=${encodeURIComponent(q)}`);
  if (feed.error) return <div className="mx-auto max-w-3xl px-6 py-16"><ErrorBox>{feed.error}</ErrorBox></div>;
  return (
    <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-8 sm:px-6 sm:py-10 lg:grid-cols-[1fr_360px]">
      <section>
        <h1 className="text-4xl font-bold tracking-tight">Friends</h1>
        <p className="mt-1 text-ink-soft">Where the people you follow went this month, and what it was really like.</p>
        <div className="mt-6 space-y-4">
          {!feed.data ? <Spinner /> : feed.data.items.length ? feed.data.items.map((it) => <FeedItem key={it.id} it={it} />)
            : <div className="card p-10 text-center text-muted">Follow a few people to see their verified visits here.</div>}
        </div>
      </section>
      <aside className="space-y-6">
        <div className="card p-5">
          <div className="flex items-center gap-2 font-semibold"><Trophy size={18} className="text-points" /> Friends this month</div>
          <ol className="mt-4 space-y-2">
            {(feed.data?.leaderboard || []).map((p, i) => (
              <li key={p.id} className={`flex items-center gap-3 rounded-xl px-3 py-2 ${p.isMe ? 'bg-brand-soft' : ''}`}>
                <span className={`w-6 text-center font-display text-lg font-bold ${i === 0 ? 'text-points' : 'text-muted'}`}>{i + 1}</span>
                <Avatar name={p.name} color={p.avatarColor} size={30} />
                {p.isMe ? <span className="flex-1 text-sm font-semibold">You</span> : <Link to={`/u/${p.id}`} className="flex-1 text-sm font-medium hover:text-brand">{p.name}</Link>}
                <span className="text-sm font-semibold tabular-nums text-points">{p.points30d}</span>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-xs text-muted">Points from verified check-ins, reviews and “Today on site” in the last 30 days.</p>
        </div>
        <div className="card p-5">
          <div className="font-semibold">Find people</div>
          <div className="relative mt-3">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input className="input !pl-9" placeholder="Search by name" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div className="mt-3 space-y-2">
            {(people.data || []).slice(0, 8).map((u) => (
              <Link key={u.id} to={`/u/${u.id}`} className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-surface-2">
                <Avatar name={u.name} color={u.avatarColor} size={34} />
                <div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold">{u.name}</div><div className="text-xs text-muted">{u.level.name}, {u.visits} visits</div></div>
                <FollowButton userId={u.id} initial={u.isFollowing} small />
              </Link>
            ))}
          </div>
        </div>
        <div className="flex items-start gap-3 rounded-2xl border border-line p-4 text-xs text-muted">
          <Camera size={16} className="mt-0.5 shrink-0" /> Only verified visits appear here. Following someone never changes how their reviews count.
        </div>
      </aside>
    </div>
  );
}
