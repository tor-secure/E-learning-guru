import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import * as authSchema from "@/src/db/auth-schema";

const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const url = process.env.LEARNING_DATABASE_URL?.trim();

type AuthDb = ReturnType<typeof drizzle<typeof authSchema>>;

let cached: AuthDb | null = null;

function connect(): AuthDb {
  if (cached) return cached;
  const raw = url || "postgres://localhost/unused";
  const connectionUrl = raw.replace(/([?&])channel_binding=require&?/, "$1").replace(/[?&]$/, "");
  const client = postgres(connectionUrl, {
    max: isServerless ? 5 : 10,
    idle_timeout: 20,
    max_lifetime: 60 * 5,
    connect_timeout: 8,
    prepare: false,
  });
  cached = drizzle(client, { schema: authSchema });
  return cached;
}

export const authDb = new Proxy({} as AuthDb, {
  get(_target, prop, receiver) {
    const db = connect();
    const value = Reflect.get(db, prop, receiver);
    return typeof value === "function" ? value.bind(db) : value;
  },
});

export { authSchema };
