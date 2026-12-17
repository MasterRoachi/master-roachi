-- The Workshop moves in (command#48, his ruling of 17 Dec 2026): each game's
-- checklists with their ticks, and the shared files, out of the guide's
-- Workshop and onto work.'s Games, his alone.
--
-- Loaded by scripts/workshop.mjs from a folder outside this repository, and
-- read at runtime only. This repository is public: no checklist, item, tick
-- or file is ever written into the code, the docs or a commit.

-- One checklist of one game: what a list is about, not its items.
CREATE TABLE game_checklists (
  id TEXT PRIMARY KEY,        -- the Workshop's own checklist id, so its tick keys still hold
  game TEXT NOT NULL,         -- the registry's project key
  title TEXT NOT NULL,
  position INTEGER NOT NULL,  -- its place among the game's lists
  total INTEGER NOT NULL,     -- how many items it holds
  imported_at TEXT NOT NULL
);
CREATE INDEX game_checklists_game ON game_checklists (game, position);

-- A list's items, a slice of one section at a time: a section can be near a
-- megabyte, and one SQL statement may not be. A section's slices, in order,
-- make it whole. body is JSON: [{ id, title, note?, status?, items: [{ id, label, brief? }] }].
CREATE TABLE game_checklist_parts (
  checklist_id TEXT NOT NULL,
  position INTEGER NOT NULL,      -- across the whole list
  section_id TEXT NOT NULL,
  section_title TEXT NOT NULL,
  section_note TEXT,
  body TEXT NOT NULL,
  PRIMARY KEY (checklist_id, position)
);

-- Only what is ticked: unticking deletes the row. item_id is
-- <section>.<group>.<item>, the Workshop's own key.
CREATE TABLE game_checklist_ticks (
  checklist_id TEXT NOT NULL,
  item_id TEXT NOT NULL,
  ticked_at TEXT NOT NULL,
  PRIMARY KEY (checklist_id, item_id)
);

-- The files once shared on the Workshop. Their bytes are in the private R2
-- bucket work-game-media under files/<id>, never here.
CREATE TABLE game_files (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  size INTEGER NOT NULL,
  mime TEXT NOT NULL,
  note TEXT,
  shared_at TEXT NOT NULL,
  shared_by TEXT              -- who put it up on the Workshop, as a name
);
