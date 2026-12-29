-- Unpublished posts, in D1 rather than in the repository (his yes, 29 Dec
-- 2026). The repository is public, so a draft in content/writing could be
-- read by anyone, and the build gave it a page. Here it is private, as the
-- sketches already are (0022). Publishing a post commits its file and takes
-- its row out; hiding one does the reverse. See worker/drafts.ts.
--
-- `sha` is a hash of the text, sent back on save, so a save over a newer
-- version is refused.
CREATE TABLE IF NOT EXISTS drafts (
  path        TEXT PRIMARY KEY,
  text        TEXT NOT NULL,
  sha         TEXT NOT NULL,
  created_at  TEXT NOT NULL,
  updated_at  TEXT NOT NULL
);
