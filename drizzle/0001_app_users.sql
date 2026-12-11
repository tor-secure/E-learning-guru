-- Incremental. Creates only the custom-auth tables.
-- Does not alter learning_* tables or copy learner rows.
-- Not applied until explicitly approved.

CREATE TABLE IF NOT EXISTS "app_users" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "email" varchar(255) NOT NULL,
  "name" varchar(255) NOT NULL,
  "password_hash" text NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS "app_users_email_unique" ON "app_users" ("email");

CREATE TABLE IF NOT EXISTS "app_sessions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL REFERENCES "app_users"("id") ON DELETE CASCADE,
  "token_hash" text NOT NULL,
  "expires_at" timestamp with time zone NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS "app_sessions_token_hash_unique" ON "app_sessions" ("token_hash");
CREATE INDEX IF NOT EXISTS "app_sessions_user_idx" ON "app_sessions" ("user_id");
