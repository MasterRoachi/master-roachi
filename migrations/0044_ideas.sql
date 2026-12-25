-- The ideas page on work. (the agreed changes of 25 Dec 2026): games, apps and
-- Terrath pitches. Seeded once from the rig over the ingest (feed "ideas",
-- which only adds keys not already here); after that he adds, edits and drops
-- them on the page. Dropping hides an idea and keeps the row, so a second
-- seed cannot bring it back. No dates, by his word.
CREATE TABLE IF NOT EXISTS ideas (
  key TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('game', 'app', 'terrath')),
  what TEXT,
  by TEXT,
  -- A Terrath pitch shows only its title and one line until checked with Bjorn.
  checked INTEGER NOT NULL DEFAULT 0,
  dropped INTEGER NOT NULL DEFAULT 0,
  position INTEGER NOT NULL DEFAULT 0
);
