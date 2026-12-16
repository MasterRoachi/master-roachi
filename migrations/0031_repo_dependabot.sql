-- Dependabot PRs on each repo (16 Dec 2026, his yes): gate-ci checks the head
-- of each open PR opened by dependabot[bot] and the repos item carries them
-- under `dependabot`. JSON list of {number, url, commit, passed, exit,
-- timed_out, ran_at, duration_s}; null where gate-ci never fetched the repo.
-- These never touch the check_* columns, which stay the default branch's.
ALTER TABLE feed_repos ADD COLUMN dependabot TEXT;
