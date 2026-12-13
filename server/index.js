// 1True API server (Node). Routes live in routes.js and are shared with the GitHub Pages version.
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb, UPLOAD_DIR } from './db.js';
import { RULES, nowIso } from './logic.js';
import { randomHex } from './cryptox.js';
import { prepareDb, createApi, HttpError } from './routes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(__dirname, '..', 'dist');
const PORT = Number(process.env.PORT) || 3000;

const db = openDb();
if (!db.prepare('SELECT COUNT(*) AS n FROM places').get().n) console.log('First start: creating demo data…');
prepareDb(db);

const api = createApi(db, {
  savePhoto(_dataUrl, ext, base64) {
    const name = `${Date.now()}-${randomHex(4)}.${ext}`;
    fs.writeFileSync(path.join(UPLOAD_DIR, name), Buffer.from(base64, 'base64'));
    return `/uploads/${name}`;
  },
  checkInUrl: (req, slug, code) => `${req.protocol}://${req.get('host')}/check-in?place=${slug}&code=${code}`,
});

const app = express();
app.set('trust proxy', true); // behind Render / Codespaces proxies: use the real https address in QR codes
app.use(express.json({ limit: '8mb' }));
app.use((req, _res, next) => { api.authenticate(req); next(); });
for (const [method, route, handler] of api.routes) {
  app[method](route, async (req, res, next) => {
    try {
      const out = await handler(req, res);
      if (out !== undefined && !res.headersSent) res.json(out);
    } catch (e) { next(e); }
  });
}

// ---------- errors + website ----------
app.use('/api', (_req, _res, next) => next(new HttpError(404, 'Unknown API route')));
app.use((err, _req, res, _next) => {
  if (!err.status) console.error(err);
  res.status(err.status || 500).json({ error: err.status ? err.message : 'Something went wrong on the server.' });
});

app.use('/uploads', express.static(UPLOAD_DIR));
if (fs.existsSync(DIST)) {
  app.use(express.static(DIST));
  app.get('/{*any}', (_req, res) => res.sendFile(path.join(DIST, 'index.html')));
}

app.listen(PORT, () => {
  console.log(`\n  1True is running →  http://localhost:${PORT}\n  Demo mode: ${RULES.DEMO_MODE ? 'ON' : 'OFF'} · database: data/1true.db\n`);
});
