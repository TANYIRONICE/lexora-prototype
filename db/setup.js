// Creates the database (if missing), applies db/schema.sql and seeds the curriculum.
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const { Client } = require("pg");
const loadContent = require("./load-content");

async function ensureDatabase(name) {
  const admin = new Client({ database: "postgres" });
  await admin.connect();
  const { rowCount } = await admin.query("SELECT 1 FROM pg_database WHERE datname = $1", [name]);
  if (!rowCount) {
    await admin.query(`CREATE DATABASE "${name.replace(/"/g, '""')}"`);
    console.log(`Created database ${name}`);
  }
  await admin.end();
}

async function seed(db) {
  const C = loadContent();
  await db.query("BEGIN");
  for (const s of C.curriculum.systems) {
    await db.query(
      `INSERT INTO curriculum_systems (id, name, exam, classes) VALUES ($1,$2,$3,$4)
       ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, exam = EXCLUDED.exam, classes = EXCLUDED.classes`,
      [s.id, s.name, s.exam, JSON.stringify(s.classes)]);
    for (const sub of C.curriculum.subjects[s.id]) {
      await db.query(
        `INSERT INTO subjects (system_id, id, title, emoji, color) VALUES ($1,$2,$3,$4,$5)
         ON CONFLICT (system_id, id) DO UPDATE SET title = EXCLUDED.title, emoji = EXCLUDED.emoji, color = EXCLUDED.color`,
        [s.id, sub.id, sub.title, sub.emoji, sub.color]);
    }
  }
  for (const [id, l] of Object.entries(C.lessons)) {
    await db.query(
      `INSERT INTO lessons (id, title, emoji, skill, content) VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, emoji = EXCLUDED.emoji, skill = EXCLUDED.skill, content = EXCLUDED.content`,
      [id, l.title, l.emoji, l.skill, JSON.stringify(l)]);
  }
  await db.query("DELETE FROM curriculum_plan");
  for (const [systemId, subjects] of Object.entries(C.curriculum.plan)) {
    for (const [subjectId, classes] of Object.entries(subjects)) {
      for (const [cls, ids] of classes.entries()) {
        for (const [pos, lessonId] of ids.entries()) {
          await db.query("INSERT INTO curriculum_plan VALUES ($1,$2,$3,$4,$5)", [systemId, subjectId, cls, pos, lessonId]);
        }
      }
    }
  }
  await db.query("COMMIT");
}

(async () => {
  const name = process.env.PGDATABASE || "lexora";
  await ensureDatabase(name);
  const db = new Client({ database: name });
  await db.connect();
  await db.query(fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8"));
  await seed(db);
  const { rows } = await db.query(
    "SELECT (SELECT count(*) FROM curriculum_systems) systems, (SELECT count(*) FROM subjects) subjects, (SELECT count(*) FROM lessons) lessons, (SELECT count(*) FROM curriculum_plan) plan_rows");
  console.log(`Database ${name} ready:`, rows[0]);
  await db.end();
})().catch((err) => { console.error(err.message); process.exit(1); });
