-- Review only. Do not apply until approved.
-- Adds optional custom section headings for module reader content.

ALTER TABLE learning_modules
  ADD COLUMN IF NOT EXISTS section_titles jsonb NOT NULL DEFAULT '{}'::jsonb;
