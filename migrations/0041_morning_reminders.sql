-- The one morning reminder (his yes, 24 Dec 2026): one row a day, saying what
-- went to his phone and whether it arrived, so Today can show it was seen to
-- work before Ohana's own morning pushes are turned off. Counts only: no
-- titles are ever sent or kept.
CREATE TABLE IF NOT EXISTS morning_reminders (
  day     TEXT PRIMARY KEY,   -- YYYY-MM-DD, Africa/Johannesburg
  sent_at TEXT NOT NULL,      -- ISO time of the last attempt
  text    TEXT NOT NULL,      -- what was (or would have been) sent
  reached INTEGER,            -- phones it reached; 0 = not delivered; NULL = not sent
  error   TEXT                -- why not, when it was not sent
);
