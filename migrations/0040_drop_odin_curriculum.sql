-- The Odin Project curriculum removed, with its progress (his ruling,
-- 24 Dec 2026: deleted, not filled in). Backed up first, outside this
-- repository. The project page about the exercises is a separate thing and
-- stays.
--
-- Children deleted explicitly rather than trusting ON DELETE CASCADE alone.

DELETE FROM card_reviews WHERE card_id IN
  (SELECT k.id FROM cards k JOIN curriculums c ON c.id = k.curriculum_id
    WHERE c.name = 'The Odin Project');
DELETE FROM cards WHERE curriculum_id IN
  (SELECT id FROM curriculums WHERE name = 'The Odin Project');
DELETE FROM sources WHERE curriculum_id IN
  (SELECT id FROM curriculums WHERE name = 'The Odin Project');
DELETE FROM lessons WHERE module_id IN
  (SELECT m.id FROM modules m JOIN curriculums c ON c.id = m.curriculum_id
    WHERE c.name = 'The Odin Project');
DELETE FROM modules WHERE curriculum_id IN
  (SELECT id FROM curriculums WHERE name = 'The Odin Project');
DELETE FROM curriculums WHERE name = 'The Odin Project';
