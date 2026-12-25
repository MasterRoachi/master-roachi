-- The public site's "Reading" (the agreed changes of 25 Dec 2026: it comes
-- from his library, not typed by hand). The library on the rig POSTs the books
-- he is reading now to /work/api/ingest as the feed "reading_now", title and
-- author only; a good POST replaces the table, as the other rig feeds do. The
-- public GET /api/reading serves the last list, so the site keeps showing it
-- while the rig sleeps.
--
-- Read at runtime only: nothing of it is written into this public repository.

CREATE TABLE feed_reading_now (
  id TEXT PRIMARY KEY,   -- "<title>|<author>", the feed's key
  title TEXT NOT NULL,
  author TEXT,
  position INTEGER NOT NULL
);
