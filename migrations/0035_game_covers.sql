-- A cover for each game on work.'s Games, kept by the site (his ask, 17 Dec
-- 2026). A game's page may carry its own poster from its repository; a cover
-- set here is used before it. The pictures are in the private R2 bucket
-- work-game-media under the same names as the pages' pictures
-- (<hash>.s.webp and <hash>.l.webp), loaded by scripts/game-covers.mjs from a
-- folder outside this repository. Nothing about any game is written here.
CREATE TABLE game_covers (
  game TEXT PRIMARY KEY,  -- the registry's project key
  hash TEXT NOT NULL,     -- 16 hex: the picture's name in work-game-media
  set_at TEXT NOT NULL
);
