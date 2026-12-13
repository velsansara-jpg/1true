// npm run reset → deletes the database; fresh demo data is created on the next `npm start`.
import fs from 'node:fs';
import { DB_FILE } from './db.js';

for (const f of [DB_FILE, `${DB_FILE}-wal`, `${DB_FILE}-shm`]) fs.rmSync(f, { force: true });
console.log('Database deleted. Run `npm start` to create fresh demo data.');
