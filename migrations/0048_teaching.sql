-- The Teaching page (his word, 29 Dec 2026): each student's lessons in order,
-- a note after each class, and the exercises done on the full screen.
--
-- `student` is Ohana's id for them and nothing else: names, held classes and
-- payments stay in Ohana and are asked for when the page opens
-- (worker/teaching.ts). The words are loaded from outside this repository,
-- which is public.
CREATE TABLE IF NOT EXISTS teaching_plans (
  student   TEXT PRIMARY KEY,
  aim       TEXT NOT NULL,
  notes     TEXT NOT NULL DEFAULT '[]',
  position  INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS teaching_lessons (
  id        TEXT PRIMARY KEY,
  student   TEXT NOT NULL,
  position  INTEGER NOT NULL,
  title     TEXT NOT NULL,
  text      TEXT NOT NULL DEFAULT '',
  steps     TEXT NOT NULL DEFAULT '[]'
);
CREATE INDEX IF NOT EXISTS teaching_lessons_student ON teaching_lessons (student, position);
-- One a class, by Ohana's id for the class. `again` = the lesson wasn't
-- finished, so the next class has the same one.
CREATE TABLE IF NOT EXISTS teaching_notes (
  class_id    TEXT PRIMARY KEY,
  student     TEXT NOT NULL,
  did         TEXT NOT NULL DEFAULT '',
  homework    TEXT NOT NULL DEFAULT '',
  next        TEXT NOT NULL DEFAULT '',
  again       INTEGER NOT NULL DEFAULT 0,
  updated_at  TEXT NOT NULL
);
-- `body` is the plain text he edits; lib/teaching.ts reads it. No lesson = for
-- any class.
CREATE TABLE IF NOT EXISTS teaching_exercises (
  id        TEXT PRIMARY KEY,
  student   TEXT NOT NULL,
  lesson    TEXT,
  kind      TEXT NOT NULL,
  title     TEXT NOT NULL,
  body      TEXT NOT NULL,
  position  INTEGER NOT NULL DEFAULT 0,
  dropped   INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS teaching_exercises_student ON teaching_exercises (student, position);
CREATE TABLE IF NOT EXISTS teaching_results (
  id        TEXT PRIMARY KEY,
  student   TEXT NOT NULL,
  exercise  TEXT NOT NULL,
  score     INTEGER,
  of        INTEGER,
  text      TEXT NOT NULL DEFAULT '',
  at        TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS teaching_results_student ON teaching_results (student, at);
