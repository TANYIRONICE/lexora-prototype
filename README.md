# lexora-prototype
Lexora clickable learning-app prototype (Kids' English, Academy, Spelling, Maths)

## Run locally with PostgreSQL

The app still works as static files (GitHub Pages), using `localStorage`. When served by `server.js` it also syncs each device's state (parent, profiles, lesson progress) to PostgreSQL, and the curriculum is seeded into the database.

Requirements: Node.js 18+ and PostgreSQL 12+.

```bash
cp .env.example .env   # set PGHOST, PGPORT, PGUSER, PGPASSWORD, PGDATABASE (default: lexora)
npm install
npm run db:setup       # creates the database if missing, applies db/schema.sql, seeds curriculum
npm run db:check       # tests connectivity and lists tables
npm start              # http://localhost:8080
```

API: `GET /api/health`, `GET /api/lessons`, `GET|PUT /api/state/:deviceId`.
