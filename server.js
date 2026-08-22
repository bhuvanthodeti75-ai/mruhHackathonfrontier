/**
 * NEON GUARDIAN — Player Name Backend Server
 * Stores player callsigns in a local SQLite database (players.db).
 *
 * Run with:  node server.js
 * API:
 *   POST /api/players  { "name": "CALLSIGN" }  → saves name + timestamp
 *   GET  /api/players                           → returns all saved names
 */

import Database from 'better-sqlite3';
import express from 'express';
import cors from 'cors';
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ── 1. Open / create players.db ──────────────────────────────────────────────
const db = new Database(path.join(__dirname, 'players.db'));

// Create table if it doesn't exist yet
db.exec(`
  CREATE TABLE IF NOT EXISTS players (
    id        INTEGER PRIMARY KEY AUTOINCREMENT,
    name      TEXT    NOT NULL,
    joined_at TEXT    NOT NULL DEFAULT (datetime('now','localtime'))
  )
`);

// ── 2. Prepared statements ────────────────────────────────────────────────────
const insertPlayer = db.prepare('INSERT INTO players (name) VALUES (?)');
const getAllPlayers = db.prepare('SELECT id, name, joined_at FROM players ORDER BY id DESC');

// ── 3. Express app ────────────────────────────────────────────────────────────
const app = express();
app.use(cors());
app.use(express.json());

// POST /api/players — save a new player name
app.post('/api/players', (req, res) => {
  const name = (req.body?.name || '').trim().slice(0, 20);
  if (!name) {
    return res.status(400).json({ error: 'Name is required.' });
  }
  const result = insertPlayer.run(name);
  console.log(`[DB] New player saved → id=${result.lastInsertRowid}, name="${name}"`);
  res.json({ id: result.lastInsertRowid, name });
});

// GET /api/players — retrieve all saved player names
app.get('/api/players', (_req, res) => {
  const rows = getAllPlayers.all();
  res.json(rows);
});

// ── 4. Start server ───────────────────────────────────────────────────────────
const PORT = 3001;
app.listen(PORT, () => {
  console.log(`[NEON GUARDIAN] Player-name server running at http://localhost:${PORT}`);
  console.log(`[NEON GUARDIAN] Database file: ${path.join(__dirname, 'players.db')}`);
});
