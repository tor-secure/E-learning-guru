-- Adds reset-token columns on app_users only. Does not change learning_* tables.

ALTER TABLE "app_users" ADD COLUMN IF NOT EXISTS "password_reset_token_hash" text;
ALTER TABLE "app_users" ADD COLUMN IF NOT EXISTS "password_reset_expires_at" timestamp with time zone;
