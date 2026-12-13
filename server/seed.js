// DEMO DATA. Locations are real places of Tashkent region (Charvak, Chimgan, Brichmulla, Beldersay ...),
// but every venue name, person, review, rating and number below is invented for the IT Case Competition demo.
import crypto from 'node:crypto';
import { analyzeImportedReviews, RULES } from './logic.js';

// small deterministic random generator, so the demo looks the same every time
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const R = rng(2026);
const pick = (arr) => arr[Math.floor(R() * arr.length)];
const between = (a, b) => a + Math.floor(R() * (b - a + 1));
const iso = (ms) => new Date(ms).toISOString();
const DAY = 86400000, MIN = 60000;

export const PLACES = [
  // ---- connected to 1True (verified, have a kiosk QR) ----
  { slug: 'charvak-lakeside-resort', name: 'Charvak Lakeside Resort', type: 'resort', area: 'Charvak', district: 'Bostanliq', lat: 41.6282, lng: 70.0291, price: 950000, amen: ['Pool', 'Kids zone', 'Lake access', 'Restaurant', 'Parking'], desc: 'Family resort on the south shore of Charvak reservoir with an outdoor pool, kids zone and private beach.', owner: 'aziz', verified: 1, quality: 4.4, pop: 9, cats: ['stay', 'water', 'general'], cover: 195 },
  { slug: 'charvak-splash-kids-park', name: 'Charvak Splash Kids Park', type: 'activity', area: 'Charvak', district: 'Bostanliq', lat: 41.6207, lng: 70.0108, price: 120000, amen: ['Pool', 'Kids zone', 'Cafe', 'Parking'], desc: 'Small water park with shallow pools and slides for children 3–12.', owner: 'aziz', verified: 1, quality: 4.1, pop: 7, cats: ['water', 'general'], cover: 185 },
  { slug: 'chimgan-pine-lodge', name: 'Chimgan Pine Lodge', type: 'hostel', area: 'Chimgan', district: 'Bostanliq', lat: 41.5482, lng: 70.0118, price: 280000, amen: ['Breakfast', 'Wi-Fi', 'Shared kitchen', 'Parking'], desc: 'Cozy wooden hostel among the pines, 10 minutes from the Chimgan chairlift.', owner: 'malika', verified: 1, quality: 4.6, pop: 4, cats: ['stay', 'mountain', 'general'], cover: 140 },
  { slug: 'brichmulla-riverside-guesthouse', name: 'Brichmulla Riverside Guesthouse', type: 'guesthouse', area: 'Brichmulla', district: 'Bostanliq', lat: 41.6961, lng: 70.1182, price: 420000, amen: ['Breakfast', 'River view', 'Kids zone', 'Parking'], desc: 'Family-run guesthouse by the Chatkal river with home-cooked breakfast and a garden tapchan.', owner: 'malika', verified: 1, quality: 4.2, pop: 3, cats: ['stay', 'general'], cover: 160 },
  { slug: 'yusufkhona-backpackers', name: 'Yusufkhona Backpackers', type: 'hostel', area: 'Yusufkhona', district: 'Bostanliq', lat: 41.6402, lng: 70.0603, price: 180000, amen: ['Wi-Fi', 'Shared kitchen', 'Bike rental'], desc: 'Budget hostel a short walk from the reservoir, popular with students.', owner: 'malika', verified: 1, quality: 3.9, pop: 3, cats: ['stay', 'general'], cover: 210 },
  { slug: 'beldersay-ski-hike-base', name: 'Beldersay Ski & Hike Base', type: 'activity', area: 'Beldersay', district: 'Bostanliq', lat: 41.5556, lng: 70.0462, price: 250000, amen: ['Ski rental', 'Guides', 'Cafe', 'Parking'], desc: 'Ski rental and guided hikes at the foot of the Beldersay slopes.', owner: 'aziz', verified: 1, quality: 4.0, pop: 5, cats: ['mountain', 'general'], cover: 220 },
  { slug: 'gulkam-canyon-treks', name: 'Gulkam Canyon Treks', type: 'activity', area: 'Gulkam', district: 'Bostanliq', lat: 41.5205, lng: 69.9431, price: 200000, amen: ['Guides', 'Transfer from Tashkent'], desc: 'Guided one-day treks through the Gulkam canyon with transfer from Tashkent.', owner: 'aziz', verified: 1, quality: 4.7, pop: 3, cats: ['mountain', 'general'], cover: 30 },
  { slug: 'sidzhak-family-dacha', name: 'Sidzhak Family Dacha', type: 'guesthouse', area: 'Sidzhak', district: 'Bostanliq', lat: 41.6652, lng: 70.0131, price: 600000, amen: ['Pool', 'BBQ', 'Kids zone', 'Parking'], desc: 'Whole-house rental with a small pool and BBQ area, sleeps up to 10.', owner: 'bekzod', verified: 1, quality: 3.6, pop: 2, cats: ['stay', 'water', 'general'], cover: 95 },
  { slug: 'khumsan-apple-garden-camp', name: 'Khumsan Apple Garden Camp', type: 'camp', area: 'Khumsan', district: 'Bostanliq', lat: 41.6948, lng: 69.9452, price: 220000, amen: ['Tents', 'BBQ', 'Kids zone'], desc: 'Tent camp in an apple orchard by the Ugam river.', owner: 'bekzod', verified: 1, quality: 4.3, pop: 2, cats: ['mountain', 'general'], cover: 75 },
  // ---- NOT connected (no QR, only old reviews from maps / Telegram) ----
  { slug: 'blue-lagoon-charvak-hotel', name: 'Blue Lagoon Charvak Hotel', type: 'resort', area: 'Charvak', district: 'Bostanliq', lat: 41.6331, lng: 70.0452, price: 1100000, amen: ['Pool', 'Lake access', 'Restaurant'], desc: 'Hotel on the Charvak shore. Not connected to 1True — information below is not verified.', verified: 0, cover: 200, imported: 'fakeBurst' },
  { slug: 'golden-peak-villa-chimgan', name: 'Golden Peak Villa', type: 'guesthouse', area: 'Chimgan', district: 'Bostanliq', lat: 41.5421, lng: 70.0233, price: 700000, amen: ['Pool', 'Sauna', 'Parking'], desc: 'Private villa near Chimgan. Not connected to 1True — information below is not verified.', verified: 0, cover: 45, imported: 'mixedFake' },
  { slug: 'paradise-beach-club-yusufkhona', name: 'Paradise Beach Club', type: 'activity', area: 'Yusufkhona', district: 'Bostanliq', lat: 41.6441, lng: 70.0521, price: 150000, amen: ['Beach', 'Cafe', 'Music'], desc: 'Beach club on the reservoir. Not connected to 1True — information below is not verified.', verified: 0, cover: 330, imported: 'attack' },
  { slug: 'sunrise-guesthouse-gazalkent', name: 'Sunrise Guesthouse', type: 'guesthouse', area: 'Gazalkent', district: 'Bostanliq', lat: 41.5602, lng: 69.7701, price: 300000, amen: ['Breakfast', 'Parking'], desc: 'Simple guesthouse on the road to Charvak. Not connected to 1True — information below is not verified.', verified: 0, cover: 15, imported: 'normal' },
  { slug: 'ugam-valley-yurts', name: 'Ugam Valley Yurts', type: 'camp', area: 'Ugam', district: 'Bostanliq', lat: 41.6455, lng: 69.9061, price: 260000, amen: ['Yurts', 'Horse riding', 'BBQ'], desc: 'Yurt camp in the Ugam valley. Not connected to 1True — information below is not verified.', verified: 0, cover: 120, imported: 'normal' },
];

const FIRST = ['Dilnoza', 'Sardor', 'Malika', 'Jasur', 'Kamola', 'Bobur', 'Shahnoza', 'Otabek', 'Madina', 'Akmal', 'Nigora', 'Rustam', 'Feruza', 'Sherzod', 'Zarina', 'Davron', 'Laylo', 'Ulugbek', 'Gulnora', 'Timur', 'Sevara', 'Anvar', 'Mohira', 'Islom', 'Yulduz', 'Farrukh', 'Dildora', 'Azamat', 'Nodir', 'Barno', 'Elena', 'Dmitry', 'Aziza', 'Javohir', 'Munisa'];
const LASTI = ['A.', 'B.', 'D.', 'E.', 'G.', 'I.', 'K.', 'M.', 'N.', 'R.', 'S.', 'T.', 'U.', 'Y.', 'Z.'];

const FRAG = {
  general: {
    pos: ['Staff were friendly and helped us with everything.', 'The road from Tashkent took about 1.5 hours, all asphalt.', 'Good value for the price, no hidden fees.', 'Very clean territory, toilets were clean too.', 'Kids loved it, there is a safe play area.', 'Parking was free and close to the entrance.', 'Prices on the site matched what we paid.'],
    neg: ['Parking was full by 11:00 on Saturday.', 'Prices at the cafe are high, bring snacks.', 'Last 3 km of road is bumpy, drive slowly.', 'Toilets need more cleaning on busy days.', 'Staff were slow at the reception, we waited 25 minutes.', 'Too loud music in the evening.'],
  },
  stay: {
    pos: ['Room looked exactly like the photos.', 'Beds were comfortable and the room was warm.', 'Breakfast was fresh: eggs, non, honey and fruit.', 'Hot shower worked all the time.', 'Quiet at night, we slept well.'],
    neg: ['Our room was smaller than in the photos.', 'Wi-Fi only works near reception.', 'Breakfast was the same every day.', 'The shower was only lukewarm in the morning.', 'Thin walls, we heard the neighbours.'],
  },
  water: {
    pos: ['The pool was open, clean and not crowded in the morning.', 'Water in the pool was warm enough for kids.', 'Lake water was clear near the beach.', 'Lifeguard was always at the pool.'],
    neg: ['Pool was very crowded after 13:00.', 'Pool water was cold in the morning.', 'Beach area had some litter.', 'Pool closes at 18:00, earlier than written.'],
  },
  mountain: {
    pos: ['Guide knew the trail well and kept a good pace for beginners.', 'Amazing views of Big Chimgan from the trail.', 'Ski rental equipment was in good condition.', 'Trail was well marked and safe for teenagers.'],
    neg: ['Chairlift queue was 40 minutes at noon.', 'Trail was muddy after rain, bring proper shoes.', 'Rental boots were old.', 'It was colder than expected, take warm clothes.'],
  },
};

function makeReviewText(cats, rating) {
  const c1 = pick(cats), c2 = pick(cats);
  const two = (kind1, kind2) => {
    const a = pick(FRAG[c1][kind1]);
    let b = pick(FRAG[c2][kind2]);
    for (let i = 0; i < 5 && b === a; i++) b = pick(FRAG[c2][kind2]);
    return [a, b];
  };
  if (rating >= 5) { const [a, b] = two('pos', 'pos'); return `${a} ${b}`; }
  if (rating === 4) { const [a, b] = two('pos', 'neg'); return `${a} One minus: ${b.charAt(0).toLowerCase()}${b.slice(1)}`; }
  if (rating === 3) { const [a, b] = two('pos', 'neg'); return `${a} But ${b.charAt(0).toLowerCase()}${b.slice(1)}`; }
  const [a, b] = two('neg', 'neg'); return `${a} ${b}`;
}

function ratingAround(mean) {
  const x = mean + (R() - 0.5) * 2.4;
  return Math.max(1, Math.min(5, Math.round(x)));
}

// imported (old, not verified) reviews
const FAKE_5 = [
  'Best hotel ever!!! Amazing service, perfect rooms!!!',
  'Best hotel ever! Amazing service and perfect rooms!!',
  'Perfect place, super service, highly recommend!!!',
  'Super! Perfect! Best resort in Uzbekistan!!!',
  'Amazing amazing amazing. 10/10 best place!!!',
  'Wonderful place, perfect rest, excellent service!!!',
  'Excellent!!! Highly recommend to everyone!!!',
];
const FAKE_1 = ['Worst place, terrible, scam!!!', 'Terrible!!! Scam, never go here!!!', 'Horrible service. Worst. Scam!!!'];
const REAL_OLD = [
  ['We stayed 2 nights in July. Room was ok but the pool was closed for repairs, nobody told us when we booked.', 2],
  ['Photos on Instagram are from 2021, the territory looks older now. Breakfast fine, price 900k for a room is too much.', 2],
  ['Nice view of the reservoir, staff polite. Parking is small, came at 10 and got the last place.', 4],
  ['Normal guesthouse on the way, clean beds, hot water. Nothing special but fine for one night.', 4],
  ['Good plov in the evening, owner is kind. Toilet is outside, keep in mind with kids.', 3],
  ['Went with family in May, water in the river very cold but kids enjoyed the yurts and horse riding.', 4],
  ['The road last 2 km is gravel. Yurts are clean, food simple and tasty.', 4],
  ['Booked via Telegram, room did not match photos at all, much smaller and no aircon.', 1],
];
const SOURCES = ['google_maps', 'telegram', 'yandex_maps'];

export function seed(db) {
  const now = Date.now();
  const insUser = db.prepare('INSERT INTO users (name, role, city, avatar_color, created_at, is_demo_login) VALUES (?,?,?,?,?,?)');
  const hue = () => `hsl(${between(0, 359)} 60% 45%)`;

  const nodira = insUser.run('Nodira K.', 'visitor', 'Tashkent', 'hsl(330 60% 45%)', iso(now - 120 * DAY), 1).lastInsertRowid;
  const owners = {
    aziz: insUser.run('Aziz R. (Charvak Lakeside Resort)', 'organizer', 'Tashkent', 'hsl(200 60% 40%)', iso(now - 300 * DAY), 1).lastInsertRowid,
    malika: insUser.run('Malika S. (Chimgan Pine Lodge)', 'hostel', 'Chimgan', 'hsl(150 55% 35%)', iso(now - 280 * DAY), 1).lastInsertRowid,
    bekzod: insUser.run('Bekzod T.', 'organizer', 'Bostanliq', 'hsl(30 60% 40%)', iso(now - 200 * DAY), 0).lastInsertRowid,
  };
  const visitors = [];
  for (let i = 0; i < 320; i++) {
    visitors.push(insUser.run(`${FIRST[i % FIRST.length]} ${pick(LASTI)}`, 'visitor', pick(['Tashkent', 'Tashkent', 'Tashkent', 'Chirchiq', 'Samarkand', 'Almalyk']), hue(), iso(now - between(30, 400) * DAY), 0).lastInsertRowid);
  }

  const insPlace = db.prepare(`INSERT INTO places (slug,name,type,area,district,lat,lng,radius_m,description,price_from,amenities,owner_id,is_verified,qr_secret,kiosk_key,cover)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  const insVisit = db.prepare('INSERT INTO visits (user_id, place_id, checked_in_at, lat, lng, distance_m, location_mode, review_started_at) VALUES (?,?,?,?,?,?,?,?)');
  const insReview = db.prepare(`INSERT INTO reviews (place_id,user_id,visit_id,author_name,author_account_age_days,author_reviews_total,rating,text,tags,source,created_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?)`);
  const insPoints = db.prepare('INSERT INTO points_log (user_id, amount, reason, place_id, visit_id, created_at) VALUES (?,?,?,?,?,?)');
  const insDeal = db.prepare('INSERT INTO deals (place_id,title,description,points_cost,percent_off,valid_until,active,created_at) VALUES (?,?,?,?,?,?,1,?)');
  const userName = db.prepare('SELECT name FROM users WHERE id = ?');

  db.exec('BEGIN');
  for (const p of PLACES) {
    const pid = insPlace.run(p.slug, p.name, p.type, p.area, p.district, p.lat, p.lng, 500, p.desc, p.price, JSON.stringify(p.amen),
      p.owner ? owners[p.owner] : null, p.verified, p.verified ? crypto.randomBytes(24).toString('hex') : null,
      p.verified ? crypto.randomBytes(8).toString('hex') : null, String(p.cover)).lastInsertRowid;
    p.id = Number(pid);

    if (p.verified) {
      // check-ins over the last 45 days (weekends are 2.5x busier)
      for (let d = 45; d >= 1; d--) {
        const day = new Date(now - d * DAY);
        const weekend = [0, 6].includes(day.getDay());
        const count = Math.max(0, Math.round(p.pop * (weekend ? 2.5 : 1) * (0.6 + R() * 0.8) * (d > 30 ? 0.7 : 1)));
        for (let k = 0; k < count; k++) {
          const uid = pick(visitors);
          const t = new Date(day); t.setHours(between(8, 17), between(0, 59), 0, 0);
          const vid = insVisit.run(uid, pid, iso(t.getTime()), p.lat + (R() - 0.5) * 0.002, p.lng + (R() - 0.5) * 0.002, between(20, 300), 'gps', null).lastInsertRowid;
          insPoints.run(uid, RULES.POINTS_CHECKIN, 'Check-in', pid, vid, iso(t.getTime()));
          if (R() < 0.33) {
            const started = t.getTime() + between(25, 180) * MIN;
            db.prepare('UPDATE visits SET review_started_at = ? WHERE id = ?').run(iso(started), vid);
            insPoints.run(uid, RULES.POINTS_REVIEW, 'Review (points given before rating)', pid, vid, iso(started));
            const rating = ratingAround(p.quality);
            insReview.run(pid, uid, vid, userName.get(uid).name, null, null, rating, makeReviewText(p.cats, rating), '[]', '1true', iso(started + 3 * MIN));
          }
        }
      }
      // a few old imported reviews from before the place joined 1True
      const old = between(4, 7);
      for (let k = 0; k < old; k++) {
        const fake = k < 3 && R() < 0.8;
        const t = now - between(60, 200) * DAY;
        if (fake) {
          const burstT = now - 90 * DAY + k * 6 * 3600e3;
          insReview.run(pid, null, null, `${pick(FIRST)} ${pick(LASTI)}`, between(1, 8), between(1, 40), 5, pick(FAKE_5), '[]', pick(SOURCES), iso(burstT));
        } else {
          const [text, rating] = pick(REAL_OLD);
          insReview.run(pid, null, null, `${pick(FIRST)} ${pick(LASTI)}`, between(200, 2000), between(3, 20), rating, text, '[]', pick(SOURCES), iso(t));
        }
      }
      // deals (shown separately from reviews)
      const dealSets = {
        resort: [['Free kids pool pass', 'Show your 1True profile at reception — one free pool pass for a child.', 150, null], ['-10% on weekday stays', 'Monday–Thursday, any room.', 300, 10]],
        hostel: [['Free breakfast', 'One free breakfast per stay.', 100, null], ['-15% for 3+ nights', 'Book 3 nights or more.', 250, 15]],
        guesthouse: [['Free tapchan dinner tea', 'Tea and sweets in the garden.', 80, null]],
        activity: [['-10% for families', 'For groups with 2+ children.', 200, 10]],
        camp: [['Free BBQ kit', 'Coal and skewers included.', 120, null]],
      };
      for (const [title, desc, cost, pct] of dealSets[p.type] || []) {
        insDeal.run(pid, title, desc, cost, pct, iso(now + 45 * DAY), iso(now - between(3, 20) * DAY));
      }
    } else {
      const name = () => `${pick(FIRST)} ${pick(LASTI)}`;
      if (p.imported === 'fakeBurst' || p.imported === 'mixedFake') {
        const n = p.imported === 'fakeBurst' ? 9 : 6;
        const base = now - between(10, 40) * DAY;
        for (let k = 0; k < n; k++) insReview.run(p.id, null, null, name(), between(1, 9), k % 3 === 0 ? between(30, 60) : between(1, 4), 5, pick(FAKE_5), '[]', pick(SOURCES), iso(base + k * 3 * 3600e3));
        for (let k = 0; k < 3; k++) { const [t, r] = REAL_OLD[k === 0 ? 0 : k === 1 ? 1 : 7]; insReview.run(p.id, null, null, name(), between(300, 1500), between(5, 25), r, t, '[]', pick(SOURCES), iso(now - between(50, 300) * DAY)); }
      } else if (p.imported === 'attack') {
        const base = now - 20 * DAY;
        for (let k = 0; k < 5; k++) insReview.run(p.id, null, null, name(), between(1, 6), between(1, 3), 1, pick(FAKE_1), '[]', pick(SOURCES), iso(base + k * 4 * 3600e3));
        for (let k = 0; k < 3; k++) insReview.run(p.id, null, null, name(), between(1, 9), between(1, 3), 5, pick(FAKE_5), '[]', pick(SOURCES), iso(now - between(60, 90) * DAY));
        insReview.run(p.id, null, null, name(), 800, 12, 3, 'Beach is ok, music too loud after 22:00. Cafe prices high but food fresh.', '[]', 'google_maps', iso(now - 120 * DAY));
      } else {
        for (let k = 0; k < 4; k++) { const [t, r] = REAL_OLD[between(2, 6)]; insReview.run(p.id, null, null, name(), between(200, 2000), between(3, 30), r, t, '[]', pick(SOURCES), iso(now - between(30, 400) * DAY)); }
      }
    }
  }

  // Nodira's own history: 3 verified visits, 2 reviews
  const byslug = Object.fromEntries(PLACES.map((p) => [p.slug, p]));
  const hist = [
    ['chimgan-pine-lodge', 34, 5, 'Room looked exactly like the photos and it was warm at night. Great breakfast, kids loved the pine forest.'],
    ['charvak-lakeside-resort', 20, 4, 'Pool was open and clean in the morning, kids zone is safe. Parking full by 11:00 on Saturday — come early.'],
    ['gulkam-canyon-treks', 9, null, null],
  ];
  for (const [slug, daysAgo, rating, text] of hist) {
    const p = byslug[slug];
    const t = now - daysAgo * DAY;
    const vid = insVisit.run(nodira, p.id, iso(t), p.lat, p.lng, 60, 'gps', rating ? iso(t + 40 * MIN) : null).lastInsertRowid;
    insPoints.run(nodira, RULES.POINTS_CHECKIN, 'Check-in', p.id, vid, iso(t));
    if (rating) {
      insPoints.run(nodira, RULES.POINTS_REVIEW, 'Review (points given before rating)', p.id, vid, iso(t + 40 * MIN));
      insReview.run(p.id, nodira, vid, 'Nodira K.', null, null, rating, text, '[]', '1true', iso(t + 43 * MIN));
    }
  }
  db.exec('COMMIT');

  runAiCheck(db);
  refreshLiveSeed(db);
}

// AI check of every imported (not QR-verified) review, place by place
export function runAiCheck(db) {
  const places = db.prepare('SELECT id FROM places').all();
  const upd = db.prepare('UPDATE reviews SET ai_flagged = ?, ai_score = ?, ai_reasons = ? WHERE id = ?');
  for (const { id } of places) {
    const rows = db.prepare('SELECT * FROM reviews WHERE place_id = ? AND visit_id IS NULL').all(id);
    const res = analyzeImportedReviews(rows);
    for (const [rid, r] of res) upd.run(r.flagged ? 1 : 0, r.score, JSON.stringify(r.reasons), rid);
  }
}

// "Today on site" demo reports are re-created relative to the current time on every start,
// so the "last 24 hours" block is never empty during a demo.
const LIVE_SEED = {
  water: [['quiet', 'warm', 'good', 'Pool open, water warm, almost empty before 11.', 'pool'], ['busy', 'warm', 'traffic', 'Very busy after lunch, pool full. Traffic jam near Gazalkent.', 'crowd'], ['moderate', 'cold', 'good', 'Lake water still cold, kids only in the pool.', 'lake']],
  stay: [['quiet', 'none', 'good', 'Room clean, exactly like photos. Quiet morning.', 'room'], ['moderate', 'none', 'bumpy', 'Last part of the road is bumpy after rain.', 'road']],
  mountain: [['moderate', 'none', 'good', 'Trail dry, great visibility of Big Chimgan.', 'mountain'], ['busy', 'none', 'traffic', 'Long queue at the chairlift around noon.', 'crowd'], ['quiet', 'none', 'bumpy', 'Some mud on the lower trail, bring good shoes.', 'mountain']],
  general: [['moderate', 'none', 'good', 'Parking still has space, road all asphalt.', 'road']],
};

export function refreshLiveSeed(db) {
  const now = Date.now();
  const old = db.prepare('SELECT visit_id FROM live_reports WHERE is_seed = 1').all().map((r) => r.visit_id);
  db.exec('BEGIN');
  db.exec('DELETE FROM live_reports WHERE is_seed = 1');
  const delV = db.prepare('DELETE FROM visits WHERE id = ? AND NOT EXISTS (SELECT 1 FROM reviews WHERE visit_id = visits.id) AND NOT EXISTS (SELECT 1 FROM live_reports WHERE visit_id = visits.id)');
  for (const v of old) { db.prepare('DELETE FROM points_log WHERE visit_id = ?').run(v); delV.run(v); }

  const places = db.prepare('SELECT * FROM places WHERE is_verified = 1').all();
  const visitors = db.prepare("SELECT id FROM users WHERE role = 'visitor' AND is_demo_login = 0").all().map((u) => u.id);
  const insVisit = db.prepare('INSERT INTO visits (user_id, place_id, checked_in_at, lat, lng, distance_m, location_mode) VALUES (?,?,?,?,?,?,?)');
  const insLive = db.prepare('INSERT INTO live_reports (place_id,user_id,visit_id,crowd,water,road,note,photo,created_at,is_seed) VALUES (?,?,?,?,?,?,?,?,?,1)');
  const insPoints = db.prepare('INSERT INTO points_log (user_id, amount, reason, place_id, visit_id, created_at) VALUES (?,?,?,?,?,?)');
  const r2 = rng(Math.floor(now / DAY));
  for (const p of places) {
    const meta = PLACES.find((x) => x.slug === p.slug);
    const pool = meta.cats.flatMap((c) => LIVE_SEED[c] || []);
    const n = 2 + Math.floor(r2() * 3);
    for (let k = 0; k < n; k++) {
      const [crowd, water, road, note, photo] = pool[Math.floor(r2() * pool.length)];
      const t = now - Math.floor((0.5 + r2() * 20) * 3600e3);
      const uid = visitors[Math.floor(r2() * visitors.length)];
      const vid = insVisit.run(uid, p.id, iso(t - 35 * MIN), p.lat, p.lng, 80, 'gps').lastInsertRowid;
      insPoints.run(uid, RULES.POINTS_CHECKIN, 'Check-in', p.id, vid, iso(t - 35 * MIN));
      insPoints.run(uid, RULES.POINTS_LIVE, 'Today on site report', p.id, vid, iso(t));
      insLive.run(p.id, uid, vid, crowd, water, road, note, `/scenes/${photo}.svg`, iso(t));
    }
  }
  db.exec('COMMIT');
}
