-- A picture for an idea (28 Dec 2026, his yes): the key of a picture in the
-- private media bucket (work-game-media), named by its content like the game
-- pictures ("<16 hex>.l.webp") and served by /work/api/game-media behind
-- Access. Never in the public repository: the ideas are his. Made with
-- Codex's image tool, one style for all. A Terrath pitch not yet checked with
-- Bjorn gets none, and the page would not show one if it had.
ALTER TABLE ideas ADD COLUMN picture TEXT;
