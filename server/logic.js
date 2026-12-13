// Core rules of 1True: rotating codes, location check, trust score, AI check of old reviews.
import crypto from 'node:crypto';

export const RULES = {
  CODE_PERIOD_MS: 5000,      // the kiosk code changes every 5 seconds
  CODE_GRACE_WINDOWS: 3,     // a code is still accepted for 3 more periods (~15 s) so people can type or scan it
  UNLOCK_MINUTES: 20,        // review + "today on site" unlock 20 minutes after check-in
  LIVE_WINDOW_HOURS: 24,     // "Fresh in the last 24 hours"
  POINTS_CHECKIN: 10,
  POINTS_REVIEW: 50,         // given when the review is started, BEFORE the rating is chosen
  POINTS_LIVE: 20,
  DEMO_MODE: process.env.DEMO_MODE !== 'false',
};

export const nowIso = () => new Date().toISOString();

// ---------- Rotating code (only the server can generate it) ----------
export function codeForWindow(secret, placeId, window) {
  const h = crypto.createHmac('sha256', secret).update(`${placeId}:${window}`).digest();
  const num = h.readUInt32BE(0) % 1_000_000;
  return String(num).padStart(6, '0');
}

export function currentCode(place, now = Date.now()) {
  const window = Math.floor(now / RULES.CODE_PERIOD_MS);
  return {
    code: codeForWindow(place.qr_secret, place.id, window),
    window,
    expiresInMs: RULES.CODE_PERIOD_MS - (now % RULES.CODE_PERIOD_MS),
    periodMs: RULES.CODE_PERIOD_MS,
  };
}

export function isCodeValid(place, code, now = Date.now()) {
  if (!place.qr_secret || !/^\d{6}$/.test(String(code))) return false;
  const window = Math.floor(now / RULES.CODE_PERIOD_MS);
  for (let i = 0; i <= RULES.CODE_GRACE_WINDOWS; i++) {
    const expected = codeForWindow(place.qr_secret, place.id, window - i);
    if (crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(String(code)))) return true;
  }
  return false;
}

// ---------- Location ----------
export function distanceMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(a)));
}

// ---------- Trust score ----------
// Only QR-verified reviews count. Each review is weighted by the author's profile:
// more verified visits = more weight (1.0 ... 2.5). Old reviews (>180 days) count half.
// A Bayesian prior pulls places with very few reviews toward the middle, so 2 reviews can't give 10/10.
export function profileWeight(verifiedVisits) {
  return 1 + 0.15 * Math.min(Math.max(verifiedVisits - 1, 0), 10);
}

export function computeTrust(reviews /* [{rating, created_at, author_visits}] */) {
  if (!reviews.length) return { score: null, count: 0 };
  const PRIOR_WEIGHT = 3, PRIOR_MEAN = 3.5;
  let sw = 0, swr = 0;
  const now = Date.now();
  for (const r of reviews) {
    const ageDays = (now - new Date(r.created_at).getTime()) / 86400000;
    const w = profileWeight(r.author_visits || 1) * (ageDays > 180 ? 0.5 : 1);
    sw += w; swr += w * r.rating;
  }
  const mean = (swr + PRIOR_WEIGHT * PRIOR_MEAN) / (sw + PRIOR_WEIGHT);
  return { score: Math.round(mean * 2 * 10) / 10, count: reviews.length };
}

// ---------- AI check of old (imported) reviews ----------
// A transparent rule-based detector: every flag comes with a human-readable reason.
// Roadmap: replace with a fine-tuned multilingual transformer (RU/UZ) trained on labelled reviews.
const DETAIL_WORDS = /\b(room|pool|water|road|staff|breakfast|dinner|price|wifi|wi-fi|beach|bed|shower|parking|kids|children|food|toilet|clean|dirty|noise|view|lift|ski|trail|guide|bathroom|aircon|heating|reception|plov|sum|uzs|\d+)\b/i;
const HYPE_WORDS = /(best|amazing|perfect|incredible|awesome|wonderful|super|excellent|fantastic|!!+|worst|terrible|scam|horrible)/gi;

const words = (t) => new Set(t.toLowerCase().replace(/[^a-z0-9а-яё\s]/gi, ' ').split(/\s+/).filter((w) => w.length > 2));
function jaccard(a, b) {
  const A = words(a), B = words(b);
  if (!A.size || !B.size) return 0;
  let inter = 0;
  for (const w of A) if (B.has(w)) inter++;
  return inter / (A.size + B.size - inter);
}

export function analyzeImportedReviews(reviews /* all imported reviews of ONE place */) {
  const results = new Map();
  for (const r of reviews) {
    const reasons = [];
    let score = 0;
    const t = new Date(r.created_at).getTime();

    if (r.author_account_age_days != null && r.author_account_age_days < 14) {
      score += 0.3;
      reasons.push(`New account — created ${r.author_account_age_days} day${r.author_account_age_days === 1 ? '' : 's'} before this review`);
    }
    const burst = reviews.filter((o) => Math.abs(new Date(o.created_at).getTime() - t) <= 48 * 3600e3);
    if (burst.length >= 4) {
      score += 0.3;
      reasons.push(`Part of a burst: ${burst.length} reviews for this place within 48 hours`);
    }
    const twin = reviews.find((o) => o !== r && jaccard(o.text, r.text) >= 0.5);
    if (twin) {
      score += 0.35;
      reasons.push(`Text is almost identical to another review (by “${twin.author_name}”)`);
    }
    if ((r.rating === 5 || r.rating === 1) && r.text.length < 70 && !DETAIL_WORDS.test(r.text)) {
      score += 0.2;
      reasons.push('Extreme rating with a very short text and no concrete details');
    }
    const hype = (r.text.match(HYPE_WORDS) || []).length;
    if (hype >= 3) {
      score += 0.15;
      reasons.push('Over-the-top wording typical of paid reviews');
    }
    if (r.author_reviews_total >= 25 && (r.author_account_age_days ?? 999) < 60) {
      score += 0.25;
      reasons.push(`Account posted ${r.author_reviews_total} reviews in under 2 months`);
    }
    score = Math.min(0.99, score);
    results.set(r.id, { flagged: score >= 0.45, score: Math.round(score * 100) / 100, reasons });
  }
  return results;
}
