-- The Morning Briefing as work.'s front page (command#28, 16 Dec 2026).
--
-- The morning check-in POSTs the briefing it builds (checkin-build's
-- window.BRIEFING) to /work/api/ingest as the fourth feed, "briefing", one
-- item a morning. Each good POST replaces this table, as the other feeds do;
-- feed_runs records it. The page renders it above the live dashboard.
--
-- The briefing lives only here, read at runtime. This repository is public,
-- and none of it is ever written into the code, the docs or a commit.
CREATE TABLE feed_briefing (
  date TEXT PRIMARY KEY,   -- the morning it is for, YYYY-MM-DD
  body TEXT NOT NULL       -- the whole briefing, as JSON
);
