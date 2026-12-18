-- The Commands page on work.'s Tools (command#32, his pick of 17 Dec 2026:
-- "I'm getting lost in all these commands"). The rig's `work-feed agents`
-- POSTs the whole set to /work/api/ingest as the feed "agents": every agent,
-- every command-line program and every tool he or the agents run, each with
-- what it does. A good POST replaces the table, as the other rig feeds do.
--
-- Read at runtime only. This repository is public, and none of it is ever
-- written into the code, the docs or a commit.

CREATE TABLE feed_agents (
  id TEXT PRIMARY KEY,   -- "<kind>:<name>", the feed's key (kind, name)
  kind TEXT NOT NULL,    -- agent | cli | tool
  name TEXT NOT NULL,    -- what he types or calls it
  does TEXT NOT NULL,    -- one plain sentence
  use_when TEXT,         -- when he'd reach for it
  who TEXT,              -- you | agents | timer: who normally runs it
  examples TEXT,         -- JSON: [{ cmd, does }]
  launcher TEXT,
  resolves_to TEXT,
  version TEXT,
  runs_on TEXT,
  project TEXT,
  twin TEXT
);
