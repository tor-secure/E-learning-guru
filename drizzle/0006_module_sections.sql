-- Adds the extra module section bodies for the fixed 15-section learner curriculum.
-- Existing columns continue to power Introduction, Learning Objectives, Video,
-- Key Concept, Sections/Rules, Real-Life Examples, Case Study, and Knowledge Check.

ALTER TABLE learning_modules
  ADD COLUMN IF NOT EXISTS prerequisites text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS glossary text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS cybersecurity_angle text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS dos_and_donts text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS practical_checklist jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS organisation_action text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS module_summary text NOT NULL DEFAULT '';
