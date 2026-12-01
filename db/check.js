// Verifies the app can reach PostgreSQL and the schema is in place.
const pool = require("./pool");

(async () => {
  const { rows: [info] } = await pool.query("SELECT current_database() db, current_user usr, inet_server_addr() host, inet_server_port() port, version()");
  console.log(`Connected to ${info.db} as ${info.usr} on ${info.host}:${info.port}`);
  console.log(info.version);
  const { rows } = await pool.query(
    "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name");
  console.log("Tables:", rows.map((r) => r.table_name).join(", "));
  const { rows: [counts] } = await pool.query("SELECT (SELECT count(*) FROM lessons) lessons, (SELECT count(*) FROM devices) devices");
  console.log("Rows:", counts);
  await pool.end();
})().catch((err) => { console.error("Database check failed:", err.message); process.exit(1); });
