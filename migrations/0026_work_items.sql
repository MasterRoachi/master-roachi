-- The work dashboard's copy of his open work (command#26, 16 Dec 2026).
--
-- A cron every ten minutes reads every open issue a fine-grained, read-only
-- GitHub token can see and keeps the ones labelled group:*, which is how
-- work-issue files work. Each good poll replaces the whole table in one batch,
-- so a closed issue drops off and a failed poll leaves the last good copy.
--
-- The work list lives only here, read at runtime. This repository is public,
-- and none of it is ever written into the code, the docs or a commit.
CREATE TABLE work_items (
  repo TEXT NOT NULL,          -- owner/name
  number INTEGER NOT NULL,
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  status TEXT NOT NULL,        -- 'Waiting on you', 'Waiting on others' or 'Open', from the labels
  grp TEXT NOT NULL,           -- the group: label's value, e.g. site
  keeper TEXT,                 -- who keeps that group, by work-issue's rule
  labels TEXT NOT NULL,        -- every label, as a JSON array
  recommended TEXT,            -- the body's first line starting **Recommended:**, without it
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (repo, number)
);

-- One row: when the last poll ran, and whether it worked.
CREATE TABLE work_polls (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  polled_at TEXT NOT NULL,
  ok INTEGER NOT NULL,
  items INTEGER,
  error TEXT,
  good_at TEXT                 -- the last poll that worked, which is how old the table is
);
