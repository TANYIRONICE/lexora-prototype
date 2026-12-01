-- Lexora database schema (PostgreSQL)

-- Curriculum catalogue, seeded from content.js / curriculum-*.js
CREATE TABLE IF NOT EXISTS curriculum_systems (
  id         text PRIMARY KEY,
  name       text NOT NULL,
  exam       text,
  classes    jsonb NOT NULL DEFAULT '[]'
);

CREATE TABLE IF NOT EXISTS subjects (
  system_id  text NOT NULL REFERENCES curriculum_systems(id) ON DELETE CASCADE,
  id         text NOT NULL,
  title      text NOT NULL,
  emoji      text,
  color      text,
  PRIMARY KEY (system_id, id)
);

CREATE TABLE IF NOT EXISTS lessons (
  id         text PRIMARY KEY,
  title      text NOT NULL,
  emoji      text,
  skill      text,
  content    jsonb NOT NULL
);

CREATE TABLE IF NOT EXISTS curriculum_plan (
  system_id   text NOT NULL,
  subject_id  text NOT NULL,
  class_index int  NOT NULL,
  position    int  NOT NULL,
  lesson_id   text NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  PRIMARY KEY (system_id, subject_id, class_index, position),
  FOREIGN KEY (system_id, subject_id) REFERENCES subjects(system_id, id) ON DELETE CASCADE
);

-- User data, synced from the app's per-device state
CREATE TABLE IF NOT EXISTS devices (
  id          text PRIMARY KEY,
  lang        text,
  active_id   text,
  state       jsonb NOT NULL DEFAULT '{}',
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS parents (
  device_id      text PRIMARY KEY REFERENCES devices(id) ON DELETE CASCADE,
  name           text NOT NULL,
  contact        text,
  consent_at     timestamptz,
  policy_version text
);

CREATE TABLE IF NOT EXISTS profiles (
  device_id  text NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
  id         text NOT NULL,
  name       text NOT NULL,
  type       text NOT NULL,
  avatar     text,
  system     text,
  cls        int,
  lang       text,
  data       jsonb NOT NULL DEFAULT '{}',
  PRIMARY KEY (device_id, id)
);

CREATE TABLE IF NOT EXISTS lesson_progress (
  device_id   text NOT NULL,
  profile_id  text NOT NULL,
  lesson_id   text NOT NULL,
  best        int,
  stars       int,
  data        jsonb NOT NULL DEFAULT '{}',
  PRIMARY KEY (device_id, profile_id, lesson_id),
  FOREIGN KEY (device_id, profile_id) REFERENCES profiles(device_id, id) ON DELETE CASCADE
);
