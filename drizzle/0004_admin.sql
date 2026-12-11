-- Review only. Do not apply until approved.
-- Adds Super Admin grants, an audit log, and optional course fields.
-- Does not drop or rewrite learner progress.

ALTER TABLE learning_courses ADD COLUMN IF NOT EXISTS status varchar(20) NOT NULL DEFAULT 'published';
ALTER TABLE learning_courses ADD COLUMN IF NOT EXISTS thumbnail_url text;
ALTER TABLE learning_courses ADD COLUMN IF NOT EXISTS category varchar(80) NOT NULL DEFAULT '';
ALTER TABLE learning_courses ADD COLUMN IF NOT EXISTS outcomes jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE learning_courses ADD COLUMN IF NOT EXISTS prerequisites text NOT NULL DEFAULT '';
ALTER TABLE learning_courses ADD COLUMN IF NOT EXISTS display_order integer NOT NULL DEFAULT 0;

UPDATE learning_courses SET status = 'draft' WHERE published = false;

CREATE TABLE IF NOT EXISTS app_admin_grants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id text NOT NULL,
  role varchar(32) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT app_admin_grants_user_role_unique UNIQUE (auth_user_id, role)
);

CREATE TABLE IF NOT EXISTS admin_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id text NOT NULL,
  action varchar(80) NOT NULL,
  entity_type varchar(40) NOT NULL,
  entity_id text NOT NULL,
  course_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS admin_audit_log_created_idx ON admin_audit_log (created_at);
