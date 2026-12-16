-- The rig's feeds into the work dashboard (command#27, 16 Dec 2026).
--
-- Omega's timers on the rig POST a snapshot to /work/api/ingest behind a
-- path-scoped Access app with a service token (worker/feeds.ts). Each good
-- POST replaces its feed's table in one D1 batch, as the GitHub poll does
-- with work_items. Three feeds today: hosts, repos and projects.
--
-- The data lives only here, read at runtime. This repository is public, and
-- none of it is ever written into the code, the docs or a commit.

-- Every snapshot received, the last 30 per feed: idempotency and staleness.
CREATE TABLE feed_runs (
  feed TEXT NOT NULL,
  generated_at TEXT NOT NULL,
  received_at TEXT NOT NULL,
  host TEXT NOT NULL,
  items INTEGER NOT NULL,
  PRIMARY KEY (feed, generated_at)
);

-- Each registry host as the rig found it. alert is Omega's, null when fine.
CREATE TABLE feed_hosts (
  hostname TEXT PRIMARY KEY,
  project TEXT,
  grp TEXT,
  expected TEXT,
  http_status INTEGER,
  gated INTEGER,
  access_app TEXT,
  alert TEXT,
  checked_at TEXT
);

-- The git state of each registry project with a path. ahead and behind are
-- null when the fetch failed.
CREATE TABLE feed_repos (
  project TEXT PRIMARY KEY,
  repo TEXT,
  branch TEXT,
  ahead INTEGER,
  behind INTEGER,
  dirty INTEGER,
  untracked INTEGER,
  fetch_ok INTEGER,
  last_commit_sha TEXT,
  last_commit_at TEXT,
  last_commit_subject TEXT,
  checked_at TEXT
);

-- projects.json with its paths and targets stripped by the rig.
CREATE TABLE feed_projects (
  key TEXT PRIMARY KEY,
  name TEXT,
  grp TEXT,
  state TEXT,
  github TEXT,
  hosts TEXT,     -- JSON array
  check_cmd TEXT,
  note TEXT
);
