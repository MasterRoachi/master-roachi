-- A card for each project on Today's projects rail (his ask, 21 Dec 2026):
-- art Codex makes for each project, inspired by it. The pictures are in the
-- private R2 bucket work-game-media under the same names as the game pages'
-- pictures (<hash>.s.webp and <hash>.l.webp), loaded by
-- `npm run project-cards` from a folder outside this repository. Most
-- projects are private, so no project is named here: the rows name them.
CREATE TABLE project_cards (
  repo TEXT PRIMARY KEY,  -- the repository's short name, in lower case
  hash TEXT NOT NULL,     -- 16 hex: the picture's name in work-game-media
  set_at TEXT NOT NULL
);
