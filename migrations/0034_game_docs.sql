-- Each game's design documents on work.'s Games (command#47/#48, his ruling
-- of 17 Dec 2026: the guide's Workshop moves in). The rig's game-page tool
-- (Omega's kit) POSTs one game's whole set to /work/api/ingest as the feed
-- "game_docs": every document, and the shelves the rig arranged them on. A
-- POST replaces the game's set; newer generated_at wins.
--
-- Read at runtime only. This repository is public, and none of it is ever
-- written into the code, the docs or a commit.

-- A game's set: when it was built, and how it is shelved.
CREATE TABLE game_doc_sets (
  game TEXT PRIMARY KEY,       -- the registry's project key
  generated_at TEXT NOT NULL,  -- when the rig built it (UTC ISO); newer wins
  received_at TEXT NOT NULL,
  source TEXT NOT NULL,        -- JSON: { commit, dirty }
  shelves TEXT NOT NULL,       -- JSON: [{ name, says, entries: [{ name, doc, anchor }] }]
  unsorted TEXT NOT NULL,      -- JSON: [slug]
  problems TEXT NOT NULL       -- JSON: [text], the map's drift
);

-- One document, whole. A big one is a few hundred kilobytes, bound as a value.
CREATE TABLE game_docs (
  game TEXT NOT NULL,
  slug TEXT NOT NULL,
  file TEXT NOT NULL,
  folder TEXT NOT NULL,
  title TEXT NOT NULL,
  opener TEXT NOT NULL,
  says TEXT NOT NULL,
  outline TEXT NOT NULL,       -- JSON: [{ level, text, id }], every heading in order
  markdown TEXT NOT NULL,
  media TEXT NOT NULL,         -- JSON: { relative path: picture hash }
  PRIMARY KEY (game, slug)
);
