-- Each game's page on work. (command#39/#40, his picks of 16 Dec 2026, g1-g6).
--
-- The rig's game-page tool (Omega's kit) POSTs one game's page.json, as it
-- completed it, to /work/api/ingest as the feed "games": one game a POST,
-- upserted by key, so a POST leaves the other games alone. Its pictures go to
-- the private R2 bucket work-game-media, never here.
--
-- The pages live only here, read at runtime. This repository is public, and
-- none of them is ever written into the code, the docs or a commit.
CREATE TABLE feed_games (
  key TEXT PRIMARY KEY,       -- the registry's project key
  generated_at TEXT NOT NULL, -- when the tool built it (UTC ISO); per game, newer wins
  received_at TEXT NOT NULL,
  body TEXT NOT NULL          -- the page, as JSON
);
