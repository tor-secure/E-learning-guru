-- Adds profile fields and optional Google sign-in.
-- password_hash becomes optional so Google-only accounts can exist.

ALTER TABLE "app_users" ALTER COLUMN "password_hash" DROP NOT NULL;
ALTER TABLE "app_users" ADD COLUMN IF NOT EXISTS "google_sub" varchar(255);
ALTER TABLE "app_users" ADD COLUMN IF NOT EXISTS "phone" varchar(32);
ALTER TABLE "app_users" ADD COLUMN IF NOT EXISTS "organization" varchar(255);
ALTER TABLE "app_users" ADD COLUMN IF NOT EXISTS "job_title" varchar(255);
ALTER TABLE "app_users" ADD COLUMN IF NOT EXISTS "city" varchar(255);
CREATE UNIQUE INDEX IF NOT EXISTS "app_users_google_sub_unique" ON "app_users" ("google_sub");
