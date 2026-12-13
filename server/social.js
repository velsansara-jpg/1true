// Medals, levels, friends feed, 1True Pass and demo data for these features.
import { profileWeight } from './logic.js';

const DAY = 86400000;
const nowIso = () => new Date().toISOString();

// ---------- levels ----------
export const LEVELS = [
  { min: 0, name: 'Newcomer' },
  { min: 150, name: 'Explorer' },
  { min: 400, name: 'Trusted guest' },
  { min: 800, name: 'Local expert' },
  { min: 1500, name: 'Legend of Chatkal' },
];
export function levelFor(points) {
  let i = 0;
  while (i + 1 < LEVELS.length && points >= LEVELS[i + 1].min) i++;
  const next = LEVELS[i + 1] || null;
  return { index: i + 1, name: LEVELS[i].name, points, nextName: next?.name || null, nextAt: next?.min || null, from: LEVELS[i].min };
}

// ---------- medals ----------
// tier decides the medal's metal in the UI; shape decides its icon.
const MEDALS = [
  { id: 'first-step', title: 'First step', desc: 'Check in at any place with the live code', tier: 'bronze', icon: 'flag', target: 1, metric: 'visits' },
  { id: 'explorer', title: 'Explorer', desc: 'Visit 5 different places', tier: 'silver', icon: 'compass', target: 5, metric: 'places' },
  { id: 'storyteller', title: 'Storyteller', desc: 'Write 5 verified reviews', tier: 'silver', icon: 'quote', target: 5, metric: 'reviews' },
  { id: 'honest-critic', title: 'Honest critic', desc: 'Write a review of 3 stars or fewer: honesty counts', tier: 'gold', icon: 'scale', target: 1, metric: 'lowReviews' },
  { id: 'reporter', title: 'Today reporter', desc: 'Share “Today on site” 3 times', tier: 'turquoise', icon: 'camera', target: 3, metric: 'live' },
  { id: 'lake-lover', title: 'Charvak lover', desc: '3 visits around Charvak reservoir', tier: 'turquoise', icon: 'wave', target: 3, metric: 'lake' },
  { id: 'mountain-soul', title: 'Mountain soul', desc: '3 visits in Chimgan, Beldersay or Gulkam', tier: 'silver', icon: 'peak', target: 3, metric: 'mountain' },
  { id: 'weekend-warrior', title: 'Weekend warrior', desc: 'Check in on 4 different weekends', tier: 'gold', icon: 'sun', target: 4, metric: 'weekends' },
  { id: 'early-bird', title: 'Early bird', desc: 'Check in before 9:00', tier: 'bronze', icon: 'sunrise', target: 1, metric: 'early' },
  { id: 'trusted-voice', title: 'Trusted voice', desc: 'Reach profile weight ×2.0 (8 verified visits)', tier: 'gold', icon: 'shield', target: 8, metric: 'visits' },
];
const LAKE = ['Charvak', 'Yusufkhona', 'Sidzhak'];
const MOUNTAIN = ['Chimgan', 'Beldersay', 'Gulkam'];

export function achievementsFor(db, userId) {
  const visits = db.prepare(`SELECT v.checked_in_at, p.area, p.id AS place_id FROM visits v JOIN places p ON p.id = v.place_id WHERE v.user_id = ? ORDER BY v.checked_in_at`).all(userId);
  const reviews = db.prepare('SELECT rating, created_at FROM reviews WHERE user_id = ? AND visit_id IS NOT NULL ORDER BY created_at').all(userId);
  const live = db.prepare('SELECT created_at FROM live_reports WHERE user_id = ? ORDER BY created_at').all(userId);
  const weekendKey = (iso) => { const d = new Date(iso); const sat = new Date(d); sat.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 1) % 7)); return sat.toISOString().slice(0, 10); };
  const isWeekend = (iso) => [0, 6].includes(new Date(iso).getUTCDay());
  const tashkentHour = (iso) => (new Date(iso).getUTCHours() + 5) % 24;

  // for each metric: a list of event dates in order, so we know when the target was reached
  const events = {
    visits: visits.map((v) => v.checked_in_at),
    places: (() => { const seen = new Set(); return visits.filter((v) => !seen.has(v.place_id) && seen.add(v.place_id)).map((v) => v.checked_in_at); })(),
    reviews: reviews.map((r) => r.created_at),
    lowReviews: reviews.filter((r) => r.rating <= 3).map((r) => r.created_at),
    live: live.map((l) => l.created_at),
    lake: visits.filter((v) => LAKE.includes(v.area)).map((v) => v.checked_in_at),
    mountain: visits.filter((v) => MOUNTAIN.includes(v.area)).map((v) => v.checked_in_at),
    weekends: (() => { const seen = new Set(); return visits.filter((v) => isWeekend(v.checked_in_at)).filter((v) => { const k = weekendKey(v.checked_in_at); return !seen.has(k) && seen.add(k); }).map((v) => v.checked_in_at); })(),
    early: visits.filter((v) => tashkentHour(v.checked_in_at) < 9).map((v) => v.checked_in_at),
  };
  return MEDALS.map((m) => {
    const list = events[m.metric];
    const progress = Math.min(list.length, m.target);
    return { ...m, progress, earned: list.length >= m.target, earnedAt: list.length >= m.target ? list[m.target - 1] : null, metric: undefined };
  });
}

export function pointsFor(db, userId, sinceIso = null) {
  return sinceIso
    ? db.prepare('SELECT COALESCE(SUM(amount),0) AS n FROM points_log WHERE user_id = ? AND created_at >= ?').get(userId, sinceIso).n
    : db.prepare('SELECT COALESCE(SUM(amount),0) AS n FROM points_log WHERE user_id = ?').get(userId).n;
}

export function publicUser(db, u, viewerId) {
  const points = pointsFor(db, u.id);
  const visits = db.prepare('SELECT COUNT(*) AS n FROM visits WHERE user_id = ?').get(u.id).n;
  const reviews = db.prepare('SELECT COUNT(*) AS n FROM reviews WHERE user_id = ? AND visit_id IS NOT NULL').get(u.id).n;
  const followers = db.prepare('SELECT COUNT(*) AS n FROM follows WHERE friend_id = ?').get(u.id).n;
  const following = db.prepare('SELECT COUNT(*) AS n FROM follows WHERE user_id = ?').get(u.id).n;
  const medals = achievementsFor(db, u.id);
  return {
    id: u.id, name: u.name, city: u.city, avatarColor: u.avatar_color, memberSince: u.created_at,
    points, level: levelFor(points), visits, reviews, followers, following,
    medalsEarned: medals.filter((m) => m.earned).length, medalsTotal: medals.length,
    profileWeight: profileWeight(visits),
    isFollowing: viewerId ? !!db.prepare('SELECT 1 FROM follows WHERE user_id = ? AND friend_id = ?').get(viewerId, u.id) : false,
    isMe: viewerId === u.id,
  };
}

// ---------- feed ----------
export function feedFor(db, userId, limit = 40) {
  const ids = db.prepare('SELECT friend_id FROM follows WHERE user_id = ?').all(userId).map((r) => r.friend_id);
  if (!ids.length) return [];
  const ph = ids.map(() => '?').join(',');
  const since = new Date(Date.now() - 30 * DAY).toISOString();
  const rows = [
    ...db.prepare(`SELECT 'review' AS type, r.id, r.user_id, r.place_id, r.created_at, r.rating, r.text, NULL AS crowd, NULL AS water, NULL AS road, NULL AS photo
                   FROM reviews r WHERE r.visit_id IS NOT NULL AND r.user_id IN (${ph}) AND r.created_at >= ?`).all(...ids, since),
    ...db.prepare(`SELECT 'live' AS type, l.id, l.user_id, l.place_id, l.created_at, NULL, l.note, l.crowd, l.water, l.road, l.photo
                   FROM live_reports l WHERE l.user_id IN (${ph}) AND l.created_at >= ?`).all(...ids, since),
    ...db.prepare(`SELECT 'checkin' AS type, v.id, v.user_id, v.place_id, v.checked_in_at AS created_at, NULL, NULL, NULL, NULL, NULL, NULL
                   FROM visits v WHERE v.user_id IN (${ph}) AND v.checked_in_at >= ?
                   AND NOT EXISTS (SELECT 1 FROM reviews r WHERE r.visit_id = v.id) AND NOT EXISTS (SELECT 1 FROM live_reports l WHERE l.visit_id = v.id)`).all(...ids, since),
  ].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, limit);
  const user = db.prepare('SELECT id, name, avatar_color FROM users WHERE id = ?');
  const place = db.prepare('SELECT slug, name, area, type, cover FROM places WHERE id = ?');
  return rows.map((r) => {
    const u = user.get(r.user_id); const p = place.get(r.place_id);
    return { type: r.type, id: `${r.type}-${r.id}`, createdAt: r.created_at, user: { id: u.id, name: u.name, avatarColor: u.avatar_color },
      place: { slug: p.slug, name: p.name, area: p.area, type: p.type, cover: Number(p.cover) },
      rating: r.rating, text: r.text, crowd: r.crowd, water: r.water, road: r.road, photo: r.photo };
  });
}

export function leaderboardFor(db, userId) {
  const ids = [userId, ...db.prepare('SELECT friend_id FROM follows WHERE user_id = ?').all(userId).map((r) => r.friend_id)];
  const since = new Date(Date.now() - 30 * DAY).toISOString();
  const user = db.prepare('SELECT id, name, avatar_color FROM users WHERE id = ?');
  return ids.map((id) => { const u = user.get(id); return { id, name: u.name, avatarColor: u.avatar_color, points30d: pointsFor(db, id, since), isMe: id === userId }; })
    .sort((a, b) => b.points30d - a.points30d);
}

// ---------- 1True Pass ----------
// 1True Pass is a pack of VISITS (not days in a row): every verified check-in at a partner place uses one visit
// and gives the member discount. A pack stays valid for a while so that it can't be kept forever.
export const PASS_PLANS = [
  { id: 'v4', title: '4 visits', visits: 4, days: 60, price: 79000, colors: ['#5B8CFF', '#3DD6E6'] },
  { id: 'v8', title: '8 visits', visits: 8, days: 90, price: 139000, colors: ['#C6F36B', '#3DD68C'], note: 'Save 12%' },
  { id: 'v16', title: '16 visits', visits: 16, days: 180, price: 249000, colors: ['#7CF0B5', '#FF8FB1'], note: 'Save 21%' },
  { id: 'v30', title: '30 visits', visits: 30, days: 365, price: 399000, colors: ['#8F86FF', '#4C6BFF'], note: 'Save 33%' },
];
export function passFor(db, userId) {
  const rows = db.prepare('SELECT * FROM passes WHERE user_id = ? AND cancelled_at IS NULL AND expires_at > ? ORDER BY started_at DESC').all(userId, nowIso());
  for (const p of rows) {
    const plan = PASS_PLANS.find((x) => x.id === p.plan);
    if (!plan) continue; // a pass from an older demo version
    const used = db.prepare('SELECT COUNT(*) AS n FROM visits WHERE pass_id = ?').get(p.id).n;
    const total = p.visits_total || plan.visits;
    if (used >= total) continue;
    const history = db.prepare(`SELECT v.checked_in_at, pl.name, pl.slug, pl.pass_percent FROM visits v JOIN places pl ON pl.id = v.place_id WHERE v.pass_id = ? ORDER BY v.checked_in_at DESC`).all(p.id)
      .map((h) => ({ at: h.checked_in_at, place: h.name, slug: h.slug, percent: h.pass_percent }));
    const daysLeft = Math.max(0, Math.ceil((new Date(p.expires_at) - Date.now()) / DAY));
    return { id: p.id, plan: p.plan, planTitle: plan.title, price: p.price, startedAt: p.started_at, expiresAt: p.expires_at,
      visitsTotal: total, visitsUsed: used, visitsLeft: total - used, daysLeft, colors: plan.colors, history };
  }
  return null;
}

// ---------- demo data for these features ----------
export function seedSocial(db) {
  if (db.prepare('SELECT COUNT(*) AS n FROM follows').get().n) return;
  const now = Date.now();
  const nodira = db.prepare("SELECT id FROM users WHERE is_demo_login = 1 AND role = 'visitor'").get()?.id;
  if (!nodira) return;
  const top = db.prepare(`SELECT u.id FROM users u JOIN visits v ON v.user_id = u.id WHERE u.role = 'visitor' AND u.is_demo_login = 0
                          GROUP BY u.id ORDER BY COUNT(*) DESC LIMIT 7`).all().map((r) => r.id);
  const insF = db.prepare('INSERT OR IGNORE INTO follows (user_id, friend_id, created_at) VALUES (?,?,?)');
  db.exec('BEGIN');
  top.forEach((id, i) => { insF.run(nodira, id, new Date(now - (40 - i) * DAY).toISOString()); if (i < 4) insF.run(id, nodira, new Date(now - (30 - i) * DAY).toISOString()); });
  // a few friendships between other people, so profiles look alive
  const others = db.prepare("SELECT id FROM users WHERE role = 'visitor' AND is_demo_login = 0 LIMIT 60").all().map((r) => r.id);
  for (let i = 0; i < others.length; i++) for (let k = 1; k <= 3; k++) insF.run(others[i], others[(i * 7 + k * 11) % others.length], new Date(now - (20 + k) * DAY).toISOString());
  insF.run(nodira, nodira, nowIso()); db.prepare('DELETE FROM follows WHERE user_id = friend_id').run();

  const slug = (s) => db.prepare('SELECT id FROM places WHERE slug = ?').get(s)?.id;
  const insFav = db.prepare('INSERT OR IGNORE INTO favorites (user_id, place_id, created_at) VALUES (?,?,?)');
  for (const s of ['brichmulla-riverside-guesthouse', 'charvak-splash-kids-park', 'khumsan-apple-garden-camp', 'beldersay-ski-hike-base']) if (slug(s)) insFav.run(nodira, slug(s), new Date(now - 5 * DAY).toISOString());

  const sat = new Date(now); sat.setUTCDate(sat.getUTCDate() + ((6 - sat.getUTCDay() + 7) % 7 || 7));
  const tripId = db.prepare('INSERT INTO trips (user_id, name, trip_date, created_at) VALUES (?,?,?,?)').run(nodira, 'Saturday with the kids', sat.toISOString().slice(0, 10), nowIso()).lastInsertRowid;
  const insTP = db.prepare('INSERT INTO trip_places (trip_id, place_id, position) VALUES (?,?,?)');
  ['charvak-splash-kids-park', 'brichmulla-riverside-guesthouse'].forEach((s, i) => slug(s) && insTP.run(tripId, slug(s), i));

  // 1True Pass member discount at each partner place (never linked to reviews or the trust score)
  const pct = { resort: 10, activity: 15, hostel: 10, guesthouse: 12, camp: 15 };
  for (const p of db.prepare('SELECT id, type FROM places WHERE is_verified = 1').all()) db.prepare('UPDATE places SET pass_percent = ? WHERE id = ?').run(pct[p.type] || 10, p.id);
  db.exec('COMMIT');
}
