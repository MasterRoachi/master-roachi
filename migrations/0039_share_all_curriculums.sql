-- Every curriculum shared in Ohana (his ruling, 24 Dec 2026).
--
-- Ohana drops the his/hers split, so every curriculum becomes shared, with
-- one shared progress as 'both' always meant (migration 0021). The column
-- stays: null still means not shared, and the dashboard's button now switches
-- between shared and not shared. 'his' and 'hers' are no longer set by
-- anything, and Ohana stops reading the difference.

UPDATE curriculums SET audience = 'both';
