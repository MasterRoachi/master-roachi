-- A lesson's permanent key (his ruling, 24 Dec 2026).
--
-- A rebuild deletes every lesson and inserts it again, so ids never survive
-- one, and until now module + lesson name was the only identity that did. A
-- name is not permanent: the curriculum check of 24 Dec will rename lessons,
-- and anything hung on a name (a tick, a card, what Ohana links to a lesson)
-- is lost when it changes.
--
-- The key is a short slug, unique within its curriculum, owned by the build
-- scripts: scripts/curriculums/<name>-keys.json maps each key to the lesson
-- it names, and apply.mjs writes it here on every rebuild. Renaming a lesson
-- means changing the name in that file and keeping the key, and the rebuild
-- carries the tick across. Null only on a lesson added by hand at the
-- dashboard, or before the first apply after this migration.
--
-- Not indexed as unique: lessons do not carry their curriculum, and apply.mjs
-- is the one writer, which refuses a duplicate before anything runs.

ALTER TABLE lessons ADD COLUMN key TEXT;
CREATE INDEX IF NOT EXISTS lessons_key ON lessons (key);
