// All API routes of 1True. The same code runs in the Node server (server/index.js)
// and inside the browser for the GitHub Pages version (client/src/lib/localServer.js).
import QRCode from 'qrcode';
import { RULES, nowIso, currentCode, isCodeValid, distanceMeters, computeTrust, profileWeight } from './logic.js';
import { seed, refreshLiveSeed, runAiCheck } from './seed.js';
import { achievementsFor, levelFor, publicUser, feedFor, leaderboardFor, passFor, PASS_PLANS, seedSocial } from './social.js';
import { randomHex } from './cryptox.js';

export class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }

// fill a fresh database with demo data, or refresh the demo "today" data of an existing one
export function prepareDb(db) {
  if (!db.prepare('SELECT COUNT(*) AS n FROM places').get().n) seed(db);
  else { runAiCheck(db); refreshLiveSeed(db); }
  seedSocial(db);
}

// env: { savePhoto(dataUrl, ext, base64) -> url, checkInUrl(req, slug, code) -> url }
export function createApi(db, env) {
  const routes = [];
  const app = {};
  for (const m of ['get', 'post', 'patch', 'delete']) app[m] = (path, handler) => routes.push([m, path, handler]);

  // ---------- helpers ----------
  const json = (v, fallback) => { try { return JSON.parse(v); } catch { return fallback; } };
  const one = (sql, ...a) => db.prepare(sql).get(...a);
  const all = (sql, ...a) => db.prepare(sql).all(...a);
  const run = (sql, ...a) => db.prepare(sql).run(...a);

  const wrap = (fn) => fn; // handlers return data or throw HttpError; the adapter turns that into a response

  function authenticate(req) {
    const token = String((req.headers && (req.headers.authorization || req.headers.Authorization)) || '').replace('Bearer ', '');
    const s = token && one('SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?', token);
    req.user = s || null;
  }
  const needUser = (req, role) => {
    if (!req.user) throw new HttpError(401, 'Please choose a profile first.');
    if (role && ![].concat(role).includes(req.user.role)) throw new HttpError(403, 'This action is not available for your profile.');
    return req.user;
  };

  function placeBySlug(slug) {
    const p = one('SELECT * FROM places WHERE slug = ?', slug);
    if (!p) throw new HttpError(404, 'Place not found');
    return p;
  }

  function verifiedVisitCount(userId) {
    return one('SELECT COUNT(*) AS n FROM visits WHERE user_id = ?', userId).n;
  }

  function trustFor(placeId) {
    const rows = all(`SELECT r.rating, r.created_at, (SELECT COUNT(*) FROM visits v WHERE v.user_id = r.user_id) AS author_visits
                      FROM reviews r WHERE r.place_id = ? AND r.visit_id IS NOT NULL`, placeId);
    return computeTrust(rows);
  }

  function publicPlace(p) {
    const trust = p.is_verified ? trustFor(p.id) : { score: null, count: 0 };
    const since = new Date(Date.now() - RULES.LIVE_WINDOW_HOURS * 3600e3).toISOString();
    const live = all('SELECT crowd, water, road, created_at FROM live_reports WHERE place_id = ? AND created_at >= ? ORDER BY created_at DESC', p.id, since);
    const imported = one('SELECT COUNT(*) AS n, SUM(ai_flagged) AS flagged, AVG(rating) AS avg FROM reviews WHERE place_id = ? AND visit_id IS NULL', p.id);
    const checkins7d = one('SELECT COUNT(*) AS n FROM visits WHERE place_id = ? AND checked_in_at >= ?', p.id, new Date(Date.now() - 7 * 86400e3).toISOString()).n;
    return {
      id: p.id, slug: p.slug, name: p.name, type: p.type, area: p.area, district: p.district,
      lat: p.lat, lng: p.lng, radiusM: p.radius_m, description: p.description, priceFrom: p.price_from,
      amenities: json(p.amenities, []), isVerified: !!p.is_verified, cover: Number(p.cover), passPercent: p.pass_percent || null,
      trustScore: trust.score, verifiedReviews: trust.count,
      oldReviews: imported.n, oldReviewsFlagged: imported.flagged || 0, oldReviewsAvg: imported.avg ? Math.round(imported.avg * 10) / 10 : null,
      live24h: { count: live.length, latest: live[0] || null },
      checkins7d,
    };
  }

  function visitState(v) {
    const unlockAt = new Date(new Date(v.checked_in_at).getTime() + RULES.UNLOCK_MINUTES * 60000);
    const review = one('SELECT id, rating FROM reviews WHERE visit_id = ?', v.id);
    const live = one('SELECT id FROM live_reports WHERE visit_id = ?', v.id);
    return {
      id: v.id, placeId: v.place_id, checkedInAt: v.checked_in_at, locationMode: v.location_mode, distanceM: v.distance_m,
      unlockAt: unlockAt.toISOString(), unlocked: Date.now() >= unlockAt.getTime(),
      reviewStarted: !!v.review_started_at, reviewId: review?.id || null, reviewRating: review?.rating || null,
      liveReportId: live?.id || null,
    };
  }

  function ownedVisit(req) {
    const user = needUser(req, 'visitor');
    const v = one('SELECT * FROM visits WHERE id = ?', Number(req.params.id));
    if (!v || v.user_id !== user.id) throw new HttpError(404, 'Visit not found');
    return { user, v, state: visitState(v) };
  }

  function savePhoto(dataUrl) {
    if (!dataUrl) return null;
    const m = /^data:image\/(png|jpe?g|webp);base64,(.+)$/.exec(dataUrl);
    if (!m) throw new HttpError(400, 'Photo must be PNG, JPG or WEBP');
    return env.savePhoto(dataUrl, m[1] === 'jpeg' ? 'jpg' : m[1], m[2]);
  }

  // ---------- public ----------
  app.get('/api/config', wrap(() => ({ rules: RULES, demoMode: RULES.DEMO_MODE })));

  app.get('/api/demo-accounts', wrap(() => all('SELECT id, name, role, city, avatar_color FROM users WHERE is_demo_login = 1 ORDER BY id')));

  app.post('/api/auth/demo', wrap((req) => {
    const u = one('SELECT * FROM users WHERE id = ? AND is_demo_login = 1', Number(req.body.userId));
    if (!u) throw new HttpError(404, 'Account not found');
    const token = randomHex(24);
    run('INSERT INTO sessions (token, user_id, created_at) VALUES (?,?,?)', token, u.id, nowIso());
    return { token, user: { id: u.id, name: u.name, role: u.role, avatarColor: u.avatar_color } };
  }));

  // Anyone can make their own traveller profile (no password in this prototype; the session lives in the browser).
  app.post('/api/auth/signup', wrap((req) => {
    const name = String(req.body?.name || '').trim().replace(/\s+/g, ' ');
    const city = String(req.body?.city || '').trim().slice(0, 40) || 'Tashkent';
    if (name.length < 2 || name.length > 40) throw new HttpError(400, 'Write your name (2–40 letters).');
    const hue = Math.floor(Math.random() * 360);
    const id = run('INSERT INTO users (name, role, city, avatar_color, created_at, is_demo_login) VALUES (?,?,?,?,?,0)', name, 'visitor', city, `hsl(${hue} 55% 45%)`, nowIso()).lastInsertRowid;
    const token = randomHex(24);
    run('INSERT INTO sessions (token, user_id, created_at) VALUES (?,?,?)', token, id, nowIso());
    return { token, user: { id: Number(id), name, role: 'visitor', avatarColor: `hsl(${hue} 55% 45%)` } };
  }));

  app.get('/api/places', wrap((req) => {
    const { q = '', type = '', area = '', verifiedOnly = '', amenity = '', sort = 'trust' } = req.query;
    let list = all('SELECT * FROM places').map(publicPlace);
    const ql = String(q).toLowerCase().trim();
    if (ql) list = list.filter((p) => `${p.name} ${p.area} ${p.description} ${p.amenities.join(' ')}`.toLowerCase().includes(ql));
    if (type) list = list.filter((p) => String(type).split(',').includes(p.type));
    if (area) list = list.filter((p) => p.area === area);
    if (verifiedOnly === '1') list = list.filter((p) => p.isVerified);
    if (amenity) for (const a of String(amenity).split(',')) list = list.filter((p) => p.amenities.includes(a));
    const sorters = {
      trust: (a, b) => (b.trustScore ?? -1) - (a.trustScore ?? -1) || b.verifiedReviews - a.verifiedReviews,
      fresh: (a, b) => b.live24h.count - a.live24h.count || (b.trustScore ?? -1) - (a.trustScore ?? -1),
      price: (a, b) => a.priceFrom - b.priceFrom,
    };
    list.sort(sorters[sort] || sorters.trust);
    return { places: list, areas: [...new Set(all('SELECT area FROM places').map((r) => r.area))].sort() };
  }));

  app.get('/api/places/:slug', wrap((req) => {
    const p = placeBySlug(req.params.slug);
    const out = publicPlace(p);
    const dist = all('SELECT rating, COUNT(*) AS n FROM reviews WHERE place_id = ? AND visit_id IS NOT NULL GROUP BY rating', p.id);
    out.ratingDistribution = [5, 4, 3, 2, 1].map((r) => ({ rating: r, count: dist.find((d) => d.rating === r)?.n || 0 }));
    if (req.user?.role === 'visitor') {
      const v = one('SELECT * FROM visits WHERE user_id = ? AND place_id = ? ORDER BY checked_in_at DESC LIMIT 1', req.user.id, p.id);
      out.myLastVisit = v ? visitState(v) : null;
    }
    out.isMine = req.user && p.owner_id === req.user.id;
    out.isFavorite = !!(req.user && one('SELECT 1 FROM favorites WHERE user_id = ? AND place_id = ?', req.user.id, p.id));
    out.friendsVisited = req.user ? all(`SELECT DISTINCT u.id, u.name, u.avatar_color AS avatarColor FROM visits v JOIN users u ON u.id = v.user_id
        JOIN follows f ON f.friend_id = v.user_id AND f.user_id = ? WHERE v.place_id = ? LIMIT 6`, req.user.id, p.id) : [];
    return out;
  }));

  app.get('/api/places/:slug/reviews', wrap((req) => {
    const p = placeBySlug(req.params.slug);
    const verified = all(`SELECT r.*, u.avatar_color, vv.checked_in_at, vv.distance_m, vv.location_mode,
                            (SELECT COUNT(*) FROM visits v WHERE v.user_id = r.user_id) AS author_visits
                          FROM reviews r JOIN users u ON u.id = r.user_id JOIN visits vv ON vv.id = r.visit_id
                          WHERE r.place_id = ? ORDER BY r.created_at DESC`, p.id)
      .map((r) => ({ id: r.id, author: r.author_name, avatarColor: r.avatar_color, rating: r.rating, text: r.text, createdAt: r.created_at,
        authorVisits: r.author_visits, weight: Math.round(profileWeight(r.author_visits) * 100) / 100, ownerReply: r.owner_reply, qrVerified: true,
        // the proof behind the review: when they checked in, how close they were, how long they stayed before writing
        proof: { checkedInAt: r.checked_in_at, distanceM: r.distance_m, locationMode: r.location_mode,
          minutesOnSite: Math.round((new Date(r.created_at) - new Date(r.checked_in_at)) / 60000) } }));
    const imported = all('SELECT * FROM reviews WHERE place_id = ? AND visit_id IS NULL ORDER BY ai_flagged DESC, created_at DESC', p.id)
      .map((r) => ({ id: r.id, author: r.author_name, rating: r.rating, text: r.text, createdAt: r.created_at, source: r.source,
        accountAgeDays: r.author_account_age_days, authorReviewsTotal: r.author_reviews_total,
        aiFlagged: !!r.ai_flagged, aiScore: r.ai_score, aiReasons: json(r.ai_reasons, []) }));
    return { verified, imported };
  }));

  app.get('/api/places/:slug/live', wrap((req) => {
    const p = placeBySlug(req.params.slug);
    const since = new Date(Date.now() - RULES.LIVE_WINDOW_HOURS * 3600e3).toISOString();
    return all(`SELECT l.*, u.name AS author, u.avatar_color FROM live_reports l JOIN users u ON u.id = l.user_id
                WHERE l.place_id = ? AND l.created_at >= ? ORDER BY l.created_at DESC`, p.id, since)
      .map((l) => ({ id: l.id, author: l.author, avatarColor: l.avatar_color, crowd: l.crowd, water: l.water, road: l.road, note: l.note, photo: l.photo, createdAt: l.created_at }));
  }));

  app.get('/api/places/:slug/deals', wrap((req) => {
    const p = placeBySlug(req.params.slug);
    return all('SELECT * FROM deals WHERE place_id = ? AND active = 1 ORDER BY points_cost', p.id)
      .map((d) => ({ id: d.id, title: d.title, description: d.description, pointsCost: d.points_cost, percentOff: d.percent_off, validUntil: d.valid_until }));
  }));

  // ---------- kiosk (reception screen) ----------
  // The code is generated ONLY here, from a secret that never leaves the server.
  app.get('/api/kiosk/:slug', wrap(async (req, res) => {
    const p = placeBySlug(req.params.slug);
    if (!p.is_verified) throw new HttpError(400, 'This place is not connected to 1True.');
    if (req.query.key !== p.kiosk_key) throw new HttpError(403, 'Wrong kiosk key. Open the kiosk from the organizer dashboard.');
    const c = currentCode(p);
    const qr = await QRCode.toDataURL(env.checkInUrl(req, p.slug, c.code), { margin: 1, width: 520, color: { dark: '#12303a', light: '#ffffff' } });
    res?.set?.('Cache-Control', 'no-store');
    res.json({ place: { name: p.name, area: p.area, slug: p.slug }, ...c, qr, serverTime: Date.now() });
  }));

  // ---------- visitor actions ----------
  app.post('/api/visits/check-in', wrap((req) => {
    const user = needUser(req, 'visitor');
    const { slug, code, lat, lng, demoLocation } = req.body || {};
    const p = placeBySlug(slug);
    if (!p.is_verified) throw new HttpError(400, 'This place is not connected to 1True yet, so visits cannot be verified here.');
    if (p.owner_id === user.id) throw new HttpError(403, 'Owners cannot check in at their own place.');
    if (!isCodeValid(p, code)) throw new HttpError(400, 'This code is wrong or expired. Codes change every 5 seconds — type the one on the screen now.');

    let useLat = Number(lat), useLng = Number(lng), mode = 'gps';
    if (demoLocation) {
      if (!RULES.DEMO_MODE) throw new HttpError(400, 'Demo location is switched off.');
      useLat = p.lat; useLng = p.lng; mode = 'demo';
    }
    if (!Number.isFinite(useLat) || !Number.isFinite(useLng)) throw new HttpError(400, 'We need your location to confirm you are at the place.');
    const d = distanceMeters(useLat, useLng, p.lat, p.lng);
    if (d > p.radius_m) throw new HttpError(400, `You seem to be ${d >= 1000 ? (d / 1000).toFixed(1) + ' km' : d + ' m'} away. Check-in works within ${p.radius_m} m of ${p.name}.`);

    const recent = one('SELECT id FROM visits WHERE user_id = ? AND place_id = ? AND checked_in_at >= ?', user.id, p.id, new Date(Date.now() - 12 * 3600e3).toISOString());
    if (recent) throw new HttpError(400, 'You already checked in here today.');

    const t = nowIso();
    const pass = p.pass_percent ? passFor(db, user.id) : null; // a partner place uses one visit of the 1True Pass
    const vid = run('INSERT INTO visits (user_id, place_id, checked_in_at, lat, lng, distance_m, location_mode, pass_id) VALUES (?,?,?,?,?,?,?,?)', user.id, p.id, t, useLat, useLng, d, mode, pass ? pass.id : null).lastInsertRowid;
    run('INSERT INTO points_log (user_id, amount, reason, place_id, visit_id, created_at) VALUES (?,?,?,?,?,?)', user.id, RULES.POINTS_CHECKIN, 'Check-in', p.id, vid, t);
    return { visit: visitState(one('SELECT * FROM visits WHERE id = ?', vid)), place: { slug: p.slug, name: p.name }, pointsAdded: RULES.POINTS_CHECKIN,
      passUsed: pass ? { percent: p.pass_percent, visitsLeft: pass.visitsLeft - 1, visitsTotal: pass.visitsTotal } : null };
  }));

  app.post('/api/visits/:id/skip-wait', wrap((req) => {
    if (!RULES.DEMO_MODE) throw new HttpError(403, 'Only available in demo mode.');
    const { v } = ownedVisit(req);
    const t = new Date(new Date(v.checked_in_at).getTime() - RULES.UNLOCK_MINUTES * 60000).toISOString();
    run('UPDATE visits SET checked_in_at = ? WHERE id = ?', t, v.id);
    return { visit: visitState(one('SELECT * FROM visits WHERE id = ?', v.id)) };
  }));

  // Step 1 of a review: points are given now — before the person has chosen any rating.
  app.post('/api/visits/:id/review/start', wrap((req) => {
    const { user, v, state } = ownedVisit(req);
    if (!state.unlocked) throw new HttpError(400, `Reviews unlock ${RULES.UNLOCK_MINUTES} minutes after check-in.`);
    if (state.reviewId) throw new HttpError(400, 'You already reviewed this visit.');
    let added = 0;
    if (!v.review_started_at) {
      const t = nowIso();
      run('UPDATE visits SET review_started_at = ? WHERE id = ?', t, v.id);
      run('INSERT INTO points_log (user_id, amount, reason, place_id, visit_id, created_at) VALUES (?,?,?,?,?,?)', user.id, RULES.POINTS_REVIEW, 'Review (points given before rating)', v.place_id, v.id, t);
      added = RULES.POINTS_REVIEW;
    }
    return { pointsAdded: added, visit: visitState(one('SELECT * FROM visits WHERE id = ?', v.id)) };
  }));

  app.post('/api/visits/:id/review', wrap((req) => {
    const { user, v, state } = ownedVisit(req);
    if (!state.unlocked) throw new HttpError(400, `Reviews unlock ${RULES.UNLOCK_MINUTES} minutes after check-in.`);
    if (!v.review_started_at) throw new HttpError(400, 'Start the review first.');
    if (state.reviewId) throw new HttpError(400, 'You already reviewed this visit.');
    const rating = Number(req.body.rating);
    const text = String(req.body.text || '').trim();
    if (!(rating >= 1 && rating <= 5)) throw new HttpError(400, 'Choose a rating from 1 to 5.');
    if (text.length < 10) throw new HttpError(400, 'Please write at least a short sentence (10+ characters).');
    const id = run(`INSERT INTO reviews (place_id,user_id,visit_id,author_name,rating,text,tags,source,created_at) VALUES (?,?,?,?,?,?,?,?,?)`,
      v.place_id, user.id, v.id, user.name, rating, text.slice(0, 1500), JSON.stringify(req.body.tags || []), '1true', nowIso()).lastInsertRowid;
    return { reviewId: id };
  }));

  app.post('/api/visits/:id/live', wrap((req) => {
    const { user, v, state } = ownedVisit(req);
    if (!state.unlocked) throw new HttpError(400, `“Today on site” unlocks ${RULES.UNLOCK_MINUTES} minutes after check-in.`);
    if (state.liveReportId) throw new HttpError(400, 'You already shared today’s status for this visit.');
    if (Date.now() - new Date(v.checked_in_at).getTime() > 24 * 3600e3) throw new HttpError(400, 'Today’s status can only be shared within 24 hours of the visit.');
    const { crowd, water = 'none', road, note = '' } = req.body || {};
    if (!['quiet', 'moderate', 'busy'].includes(crowd)) throw new HttpError(400, 'Choose how crowded it is.');
    if (!['clean', 'warm', 'cold', 'closed', 'none'].includes(water)) throw new HttpError(400, 'Unknown water status.');
    if (!['good', 'bumpy', 'traffic', 'closed'].includes(road)) throw new HttpError(400, 'Choose the road condition.');
    const photo = savePhoto(req.body.photo);
    const t = nowIso();
    const id = run('INSERT INTO live_reports (place_id,user_id,visit_id,crowd,water,road,note,photo,created_at) VALUES (?,?,?,?,?,?,?,?,?)',
      v.place_id, user.id, v.id, crowd, water, road, String(note).slice(0, 300), photo, t).lastInsertRowid;
    const livePoints = passFor(db, user.id) ? RULES.POINTS_LIVE * 2 : RULES.POINTS_LIVE; // 1True Pass: double points for today's status
    run('INSERT INTO points_log (user_id, amount, reason, place_id, visit_id, created_at) VALUES (?,?,?,?,?,?)', user.id, livePoints, livePoints > RULES.POINTS_LIVE ? 'Today on site report (Pass: double points)' : 'Today on site report', v.place_id, v.id, t);
    return { liveReportId: id, pointsAdded: livePoints };
  }));

  app.get('/api/me', wrap((req) => {
    const user = needUser(req);
    const base = { id: user.id, name: user.name, role: user.role, city: user.city, avatarColor: user.avatar_color, memberSince: user.created_at };
    if (user.role !== 'visitor') return base;
    const points = one('SELECT COALESCE(SUM(amount),0) AS n FROM points_log WHERE user_id = ?', user.id).n;
    const visits = all(`SELECT v.*, p.name AS place_name, p.slug, p.area FROM visits v JOIN places p ON p.id = v.place_id WHERE v.user_id = ? ORDER BY v.checked_in_at DESC`, user.id)
      .map((v) => ({ ...visitState(v), place: { name: v.place_name, slug: v.slug, area: v.area } }));
    const log = all(`SELECT l.*, p.name AS place_name FROM points_log l LEFT JOIN places p ON p.id = l.place_id WHERE l.user_id = ? ORDER BY l.created_at DESC LIMIT 50`, user.id)
      .map((l) => ({ id: l.id, amount: l.amount, reason: l.reason, place: l.place_name, createdAt: l.created_at }));
    const reviews = one('SELECT COUNT(*) AS n FROM reviews WHERE user_id = ?', user.id).n;
    const pub = publicUser(db, user, user.id);
    return { ...base, points, visits, pointsLog: log, reviewsCount: reviews, profileWeight: profileWeight(visits.length),
      level: levelFor(points), medals: achievementsFor(db, user.id), pass: passFor(db, user.id), followers: pub.followers, following: pub.following };
  }));

  // ---------- friends, feed, medals ----------
  app.get('/api/feed', wrap((req) => {
    const user = needUser(req, 'visitor');
    return { items: feedFor(db, user.id), leaderboard: leaderboardFor(db, user.id) };
  }));

  app.get('/api/people', wrap((req) => {
    const user = needUser(req, 'visitor');
    const q = String(req.query.q || '').trim().toLowerCase();
    let rows = all("SELECT u.* FROM users u WHERE u.role = 'visitor' AND u.id != ? AND EXISTS (SELECT 1 FROM visits v WHERE v.user_id = u.id)", user.id);
    if (q) rows = rows.filter((u) => u.name.toLowerCase().includes(q));
    return rows.map((u) => publicUser(db, u, user.id)).sort((a, b) => Number(b.isFollowing) - Number(a.isFollowing) || b.points - a.points).slice(0, 24);
  }));

  app.get('/api/users/:id', wrap((req) => {
    const u = one('SELECT * FROM users WHERE id = ?', Number(req.params.id));
    if (!u || u.role !== 'visitor') throw new HttpError(404, 'Profile not found');
    const pub = publicUser(db, u, req.user?.id);
    const reviews = all(`SELECT r.id, r.rating, r.text, r.created_at, p.slug, p.name AS place_name, p.area FROM reviews r JOIN places p ON p.id = r.place_id
                         WHERE r.user_id = ? AND r.visit_id IS NOT NULL ORDER BY r.created_at DESC LIMIT 10`, u.id)
      .map((r) => ({ id: r.id, rating: r.rating, text: r.text, createdAt: r.created_at, place: { slug: r.slug, name: r.place_name, area: r.area } }));
    const places = all(`SELECT p.slug, p.name, p.area, COUNT(*) AS n FROM visits v JOIN places p ON p.id = v.place_id WHERE v.user_id = ? GROUP BY p.id ORDER BY n DESC LIMIT 8`, u.id);
    return { ...pub, reviewsCount: pub.reviews, medals: achievementsFor(db, u.id), reviews, places };
  }));

  app.post('/api/follow/:id', wrap((req) => {
    const user = needUser(req, 'visitor');
    const id = Number(req.params.id);
    if (id === user.id) throw new HttpError(400, 'You can’t follow yourself.');
    if (!one("SELECT 1 FROM users WHERE id = ? AND role = 'visitor'", id)) throw new HttpError(404, 'Profile not found');
    run('INSERT OR IGNORE INTO follows (user_id, friend_id, created_at) VALUES (?,?,?)', user.id, id, nowIso());
    return { following: true };
  }));
  app.delete('/api/follow/:id', wrap((req) => {
    const user = needUser(req, 'visitor');
    run('DELETE FROM follows WHERE user_id = ? AND friend_id = ?', user.id, Number(req.params.id));
    return { following: false };
  }));

  // ---------- favorites and trip plans ----------
  app.get('/api/favorites', wrap((req) => {
    const user = needUser(req, 'visitor');
    return all('SELECT p.* FROM favorites f JOIN places p ON p.id = f.place_id WHERE f.user_id = ? ORDER BY f.created_at DESC', user.id).map(publicPlace);
  }));
  app.post('/api/favorites/:slug', wrap((req) => {
    const user = needUser(req, 'visitor');
    const p = placeBySlug(req.params.slug);
    run('INSERT OR IGNORE INTO favorites (user_id, place_id, created_at) VALUES (?,?,?)', user.id, p.id, nowIso());
    return { favorite: true };
  }));
  app.delete('/api/favorites/:slug', wrap((req) => {
    const user = needUser(req, 'visitor');
    const p = placeBySlug(req.params.slug);
    run('DELETE FROM favorites WHERE user_id = ? AND place_id = ?', user.id, p.id);
    return { favorite: false };
  }));

  function myTrip(req) {
    const user = needUser(req, 'visitor');
    const t = one('SELECT * FROM trips WHERE id = ? AND user_id = ?', Number(req.params.id), user.id);
    if (!t) throw new HttpError(404, 'Trip not found');
    return t;
  }
  function tripOut(t) {
    const places = all('SELECT p.*, tp.position FROM trip_places tp JOIN places p ON p.id = tp.place_id WHERE tp.trip_id = ? ORDER BY tp.position', t.id).map(publicPlace);
    return { id: t.id, name: t.name, date: t.trip_date, createdAt: t.created_at, places, budgetFrom: places.reduce((a, p) => a + (p.priceFrom || 0), 0) };
  }
  app.get('/api/trips', wrap((req) => {
    const user = needUser(req, 'visitor');
    return all('SELECT * FROM trips WHERE user_id = ? ORDER BY COALESCE(trip_date, created_at)', user.id).map(tripOut);
  }));
  app.post('/api/trips', wrap((req) => {
    const user = needUser(req, 'visitor');
    const name = String(req.body.name || '').trim();
    if (name.length < 2) throw new HttpError(400, 'Give the trip a name.');
    const date = /^\d{4}-\d{2}-\d{2}$/.test(req.body.date || '') ? req.body.date : null;
    const id = run('INSERT INTO trips (user_id, name, trip_date, created_at) VALUES (?,?,?,?)', user.id, name.slice(0, 80), date, nowIso()).lastInsertRowid;
    return tripOut(one('SELECT * FROM trips WHERE id = ?', id));
  }));
  app.delete('/api/trips/:id', wrap((req) => {
    const t = myTrip(req);
    run('DELETE FROM trip_places WHERE trip_id = ?', t.id); run('DELETE FROM trips WHERE id = ?', t.id);
    return { ok: true };
  }));
  app.post('/api/trips/:id/places', wrap((req) => {
    const t = myTrip(req);
    const p = placeBySlug(req.body.slug);
    const pos = one('SELECT COALESCE(MAX(position), -1) + 1 AS n FROM trip_places WHERE trip_id = ?', t.id).n;
    run('INSERT OR IGNORE INTO trip_places (trip_id, place_id, position) VALUES (?,?,?)', t.id, p.id, pos);
    return tripOut(t);
  }));
  app.delete('/api/trips/:id/places/:slug', wrap((req) => {
    const t = myTrip(req);
    const p = placeBySlug(req.params.slug);
    run('DELETE FROM trip_places WHERE trip_id = ? AND place_id = ?', t.id, p.id);
    return tripOut(t);
  }));
  app.post('/api/trips/:id/move', wrap((req) => {
    const t = myTrip(req);
    const slugs = Array.isArray(req.body.slugs) ? req.body.slugs : [];
    slugs.forEach((s, i) => { const p = one('SELECT id FROM places WHERE slug = ?', String(s)); if (p) run('UPDATE trip_places SET position = ? WHERE trip_id = ? AND place_id = ?', i, t.id, p.id); });
    return tripOut(t);
  }));

  // ---------- 1True Pass ----------
  // Pass = member discounts at partner places. It never changes reviews, ratings or the trust score.
  app.get('/api/pass', wrap((req) => {
    const user = needUser(req, 'visitor');
    const partners = all('SELECT * FROM places WHERE is_verified = 1 AND pass_percent IS NOT NULL ORDER BY pass_percent DESC, name').map(publicPlace);
    return { pass: passFor(db, user.id), plans: PASS_PLANS, partners, demo: RULES.DEMO_MODE };
  }));
  app.post('/api/pass/activate', wrap((req) => {
    const user = needUser(req, 'visitor');
    if (!RULES.DEMO_MODE) throw new HttpError(400, 'Payments are not connected in this prototype.');
    const plan = PASS_PLANS.find((p) => p.id === req.body.plan);
    if (!plan) throw new HttpError(400, 'Choose a plan.');
    run('UPDATE passes SET cancelled_at = ? WHERE user_id = ? AND cancelled_at IS NULL', nowIso(), user.id);
    const start = Date.now();
    run('INSERT INTO passes (user_id, plan, price, started_at, expires_at, visits_total) VALUES (?,?,?,?,?,?)', user.id, plan.id, plan.price, new Date(start).toISOString(), new Date(start + plan.days * 86400e3).toISOString(), plan.visits);
    return { pass: passFor(db, user.id) };
  }));
  app.post('/api/pass/cancel', wrap((req) => {
    const user = needUser(req, 'visitor');
    run('UPDATE passes SET cancelled_at = ? WHERE user_id = ? AND cancelled_at IS NULL', nowIso(), user.id);
    return { pass: null };
  }));

  // ---------- organizer / hostel dashboard ----------
  function myPlace(req) {
    const user = needUser(req, ['organizer', 'hostel']);
    const p = placeBySlug(req.params.slug);
    if (p.owner_id !== user.id) throw new HttpError(403, 'This is not your place.');
    return p;
  }

  app.get('/api/owner/places', wrap((req) => {
    const user = needUser(req, ['organizer', 'hostel']);
    return all('SELECT * FROM places WHERE owner_id = ? ORDER BY id', user.id).map(publicPlace);
  }));

  app.get('/api/owner/places/:slug/stats', wrap((req) => {
    const p = myPlace(req);
    const DAYS = 30;
    const from = new Date(Date.now() - (DAYS - 1) * 86400e3); from.setHours(0, 0, 0, 0);
    const rows = all('SELECT substr(checked_in_at,1,10) AS day, COUNT(*) AS n FROM visits WHERE place_id = ? AND checked_in_at >= ? GROUP BY day', p.id, from.toISOString());
    const revRows = all('SELECT substr(created_at,1,10) AS day, COUNT(*) AS n FROM reviews WHERE place_id = ? AND visit_id IS NOT NULL AND created_at >= ? GROUP BY day', p.id, from.toISOString());
    const daily = [];
    for (let i = 0; i < DAYS; i++) {
      const d = new Date(from.getTime() + i * 86400e3).toISOString().slice(0, 10);
      daily.push({ day: d, checkins: rows.find((r) => r.day === d)?.n || 0, reviews: revRows.find((r) => r.day === d)?.n || 0 });
    }
    const totals = one('SELECT COUNT(*) AS visits, COUNT(DISTINCT user_id) AS guests FROM visits WHERE place_id = ? AND checked_in_at >= ?', p.id, from.toISOString());
    const repeat = one(`SELECT COUNT(*) AS n FROM (SELECT user_id FROM visits WHERE place_id = ? GROUP BY user_id HAVING COUNT(*) > 1)`, p.id).n;
    const allGuests = one('SELECT COUNT(DISTINCT user_id) AS n FROM visits WHERE place_id = ?', p.id).n;
    const avg = one('SELECT AVG(rating) AS a, COUNT(*) AS n FROM reviews WHERE place_id = ? AND visit_id IS NOT NULL', p.id);
    const reviewRate = totals.visits ? one('SELECT COUNT(*) AS n FROM reviews WHERE place_id = ? AND visit_id IS NOT NULL AND created_at >= ?', p.id, from.toISOString()).n / totals.visits : 0;
    const crowd = all("SELECT crowd, COUNT(*) AS n FROM live_reports WHERE place_id = ? GROUP BY crowd", p.id);
    const byWeekday = all(`SELECT CAST(strftime('%w', checked_in_at) AS INTEGER) AS wd, COUNT(*) AS n FROM visits WHERE place_id = ? GROUP BY wd`, p.id);
    const reviews = all(`SELECT r.*, (SELECT COUNT(*) FROM visits v WHERE v.user_id = r.user_id) AS author_visits FROM reviews r WHERE r.place_id = ? AND r.visit_id IS NOT NULL ORDER BY r.created_at DESC LIMIT 40`, p.id)
      .map((r) => ({ id: r.id, author: r.author_name, rating: r.rating, text: r.text, createdAt: r.created_at, ownerReply: r.owner_reply, authorVisits: r.author_visits }));
    const deals = all('SELECT * FROM deals WHERE place_id = ? ORDER BY active DESC, created_at DESC', p.id)
      .map((d) => ({ id: d.id, title: d.title, description: d.description, pointsCost: d.points_cost, percentOff: d.percent_off, validUntil: d.valid_until, active: !!d.active }));
    const pub = publicPlace(p);
    return {
      place: pub,
      kioskUrl: `/kiosk/${p.slug}?key=${p.kiosk_key}`,
      daily,
      totals: { checkins30d: totals.visits, guests30d: totals.guests, repeatGuestsPct: allGuests ? Math.round((repeat / allGuests) * 100) : 0,
        avgRating: avg.a ? Math.round(avg.a * 10) / 10 : null, verifiedReviews: avg.n, reviewRatePct: Math.round(reviewRate * 100) },
      weekday: [0, 1, 2, 3, 4, 5, 6].map((wd) => ({ wd, n: byWeekday.find((r) => r.wd === wd)?.n || 0 })),
      crowd: ['quiet', 'moderate', 'busy'].map((c) => ({ crowd: c, n: crowd.find((r) => r.crowd === c)?.n || 0 })),
      reviews, deals,
    };
  }));

  app.post('/api/owner/places/:slug/deals', wrap((req) => {
    const p = myPlace(req);
    const { title, description = '', pointsCost = 0, percentOff = null, validDays = 30 } = req.body || {};
    if (!title || String(title).trim().length < 3) throw new HttpError(400, 'Give the deal a short title.');
    const pc = Math.max(0, Math.min(5000, Number(pointsCost) || 0));
    const po = percentOff ? Math.max(1, Math.min(90, Number(percentOff))) : null;
    const id = run('INSERT INTO deals (place_id,title,description,points_cost,percent_off,valid_until,active,created_at) VALUES (?,?,?,?,?,?,1,?)',
      p.id, String(title).trim().slice(0, 80), String(description).slice(0, 300), pc, po, new Date(Date.now() + Number(validDays || 30) * 86400e3).toISOString(), nowIso()).lastInsertRowid;
    return { id };
  }));

  app.patch('/api/owner/deals/:id', wrap((req) => {
    const user = needUser(req, ['organizer', 'hostel']);
    const d = one('SELECT d.* FROM deals d JOIN places p ON p.id = d.place_id WHERE d.id = ? AND p.owner_id = ?', Number(req.params.id), user.id);
    if (!d) throw new HttpError(404, 'Deal not found');
    run('UPDATE deals SET active = ? WHERE id = ?', req.body.active ? 1 : 0, d.id);
    return { ok: true };
  }));

  app.post('/api/owner/reviews/:id/reply', wrap((req) => {
    const user = needUser(req, ['organizer', 'hostel']);
    const r = one('SELECT r.* FROM reviews r JOIN places p ON p.id = r.place_id WHERE r.id = ? AND p.owner_id = ?', Number(req.params.id), user.id);
    if (!r) throw new HttpError(404, 'Review not found');
    const text = String(req.body.text || '').trim();
    if (text.length < 2) throw new HttpError(400, 'Write a reply.');
    run('UPDATE reviews SET owner_reply = ? WHERE id = ?', text.slice(0, 600), r.id); // a reply never changes the rating
    return { ok: true };
  }));


  return { routes, authenticate };
}
