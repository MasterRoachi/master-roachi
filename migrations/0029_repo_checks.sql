-- Each repo's last check, as the rig's repos feed carries it (command#34,
-- 16 Dec 2026): the state.json `gate` writes, under the item's `check` key.
-- Null throughout when the repo has no state.json yet. Whether a project has
-- a check at all is feed_projects.check_cmd.
ALTER TABLE feed_repos ADD COLUMN check_passed INTEGER;
ALTER TABLE feed_repos ADD COLUMN check_exit INTEGER;
ALTER TABLE feed_repos ADD COLUMN check_ran_at TEXT;
ALTER TABLE feed_repos ADD COLUMN check_duration_s INTEGER;
ALTER TABLE feed_repos ADD COLUMN check_commit TEXT;
ALTER TABLE feed_repos ADD COLUMN check_dirty INTEGER;
ALTER TABLE feed_repos ADD COLUMN check_command TEXT;
ALTER TABLE feed_repos ADD COLUMN check_figures TEXT;  -- JSON object
