/**
 * Ensures Super Admin credentials exist:
 *   email:    SUPER_ADMIN_EMAIL    (default admin@guru.com)
 *   password: SUPER_ADMIN_PASSWORD (default guruAdmin@2027)
 *
 * Usage: node --env-file=.env.local scripts/seed-super-admin.mjs
 */
import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import postgres from "postgres";

const email = (process.env.SUPER_ADMIN_EMAIL || "admin@guru.com").trim().toLowerCase();
const password = process.env.SUPER_ADMIN_PASSWORD || "guruAdmin@2027";
const name = "Super Admin";
const url = process.env.LEARNING_DATABASE_URL?.trim();

if (!url) {
  console.error("LEARNING_DATABASE_URL is required");
  process.exit(1);
}

const sql = postgres(url, { max: 1, prepare: false });

try {
  const existing = await sql`
    select id from auth_user where lower(email) = ${email} limit 1
  `;

  let userId = existing[0]?.id;
  const hashed = await hashPassword(password);
  const now = new Date();

  if (!userId) {
    userId = randomUUID();
    await sql`
      insert into auth_user (id, name, email, email_verified, image, created_at, updated_at)
      values (${userId}, ${name}, ${email}, true, null, ${now}, ${now})
    `;
    await sql`
      insert into auth_account (
        id, account_id, provider_id, user_id, password, created_at, updated_at
      ) values (
        ${randomUUID()}, ${userId}, 'credential', ${userId}, ${hashed}, ${now}, ${now}
      )
    `;
    console.log(`Created auth user ${email}`);
  } else {
    await sql`
      update auth_user
      set email_verified = true, name = ${name}, updated_at = ${now}
      where id = ${userId}
    `;
    const accounts = await sql`
      select id from auth_account
      where user_id = ${userId} and provider_id = 'credential'
      limit 1
    `;
    if (accounts[0]?.id) {
      await sql`
        update auth_account
        set password = ${hashed}, updated_at = ${now}
        where id = ${accounts[0].id}
      `;
    } else {
      await sql`
        insert into auth_account (
          id, account_id, provider_id, user_id, password, created_at, updated_at
        ) values (
          ${randomUUID()}, ${userId}, 'credential', ${userId}, ${hashed}, ${now}, ${now}
        )
      `;
    }
    console.log(`Updated auth user ${email}`);
  }

  const grant = await sql`
    select id from app_admin_grants
    where auth_user_id = ${userId} and role = 'super_admin'
    limit 1
  `;
  if (!grant[0]) {
    await sql`
      insert into app_admin_grants (auth_user_id, role)
      values (${userId}, 'super_admin')
    `;
    console.log("Granted super_admin");
  } else {
    console.log("super_admin grant already present");
  }

  console.log(`Ready. Sign in at /sign-in with ${email}`);
} finally {
  await sql.end({ timeout: 5 });
}
