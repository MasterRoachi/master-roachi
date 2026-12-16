-- gate-ci (command#35, 16 Dec 2026): the rig runs `gate` on each pushed
-- commit in its own clone and sends that result in the repos item's `check`
-- with source "ci", plus the remote branch head as pushed_sha. A check is
-- current when it ran on pushed_sha (last_commit_sha when pushed_sha is null).
ALTER TABLE feed_repos ADD COLUMN pushed_sha TEXT;
ALTER TABLE feed_repos ADD COLUMN check_source TEXT;  -- 'ci', or null for the working folder
