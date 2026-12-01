require("dotenv").config();
const path = require("path");
const express = require("express");
const pool = require("./db/pool");

const app = express();
const route = (fn) => (req, res, next) => Promise.resolve(fn(req, res)).catch(next);
app.use(express.json({ limit: "2mb" }));

app.get("/api/health", async (req, res) => {
  try {
    const { rows: [r] } = await pool.query("SELECT current_database() db, now() time");
    res.json({ ok: true, database: r.db, time: r.time });
  } catch (err) {
    res.status(503).json({ ok: false, error: err.message });
  }
});

app.get("/api/lessons", route(async (req, res) => {
  const { rows } = await pool.query("SELECT id, title, emoji, skill FROM lessons ORDER BY id");
  res.json(rows);
}));

app.get("/api/state/:deviceId", route(async (req, res) => {
  const { rows } = await pool.query("SELECT state, updated_at FROM devices WHERE id = $1", [req.params.deviceId]);
  if (!rows.length) return res.status(404).json({ error: "not found" });
  res.json(rows[0]);
}));

app.put("/api/state/:deviceId", route(async (req, res) => {
  const id = req.params.deviceId;
  const s = req.body || {};
  const db = await pool.connect();
  try {
    await db.query("BEGIN");
    await db.query(
      `INSERT INTO devices (id, lang, active_id, state, updated_at) VALUES ($1,$2,$3,$4, now())
       ON CONFLICT (id) DO UPDATE SET lang = EXCLUDED.lang, active_id = EXCLUDED.active_id, state = EXCLUDED.state, updated_at = now()`,
      [id, s.lang || null, s.activeId || null, JSON.stringify(s)]);
    await db.query("DELETE FROM parents WHERE device_id = $1", [id]);
    if (s.parent) {
      await db.query("INSERT INTO parents VALUES ($1,$2,$3,$4,$5)",
        [id, s.parent.name, s.parent.contact || null, s.parent.consentAt || null, s.parent.policyVersion || null]);
    }
    await db.query("DELETE FROM profiles WHERE device_id = $1", [id]);
    for (const p of s.profiles || []) {
      await db.query("INSERT INTO profiles VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)",
        [id, p.id, p.name, p.type, p.avatar || null, p.system || null, Number.isInteger(p.cls) ? p.cls : null, p.lang || null, JSON.stringify(p)]);
      for (const [lessonId, l] of Object.entries((s.progress || {})[p.id]?.lessons || {})) {
        await db.query("INSERT INTO lesson_progress VALUES ($1,$2,$3,$4,$5,$6)",
          [id, p.id, lessonId, Number.isFinite(l.best) ? l.best : null, Number.isFinite(l.stars) ? l.stars : null, JSON.stringify(l)]);
      }
    }
    await db.query("COMMIT");
    res.json({ ok: true });
  } catch (err) {
    await db.query("ROLLBACK").catch(() => {});
    res.status(400).json({ ok: false, error: err.message });
  } finally {
    db.release();
  }
}));

const PUBLIC = new Set(["/", "/index.html", "/styles.css", "/icon.svg", "/app.js", "/content.js", "/curriculum-anglo.js", "/curriculum-franco.js", "/i18n.js", "/i18n-curriculum-fr.js"]);
app.use((req, res, next) => (PUBLIC.has(req.path) ? next() : res.status(404).end()));
app.use(express.static(__dirname, { index: "index.html", dotfiles: "ignore" }));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ ok: false, error: "server error" });
});

const port = +process.env.PORT || 8080;
const host = process.env.HOST || "127.0.0.1";
app.listen(port, host, () => console.log(`Lexora running at http://${host}:${port}`));
