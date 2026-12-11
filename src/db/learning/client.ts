import "server-only";

import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import * as schema from "@/src/db/learning/schema";

const isServerless = Boolean(
  process.env.VERCEL ||
    process.env.AWS_LAMBDA_FUNCTION_NAME ||
    process.env.NETLIFY ||
    process.env.RAILWAY_ENVIRONMENT,
);

type LearningDb = ReturnType<typeof drizzle<typeof schema>>;

let cached: LearningDb | null = null;

function connect(): LearningDb {
  if (cached) return cached;
  const url = process.env.LEARNING_DATABASE_URL?.trim();
  if (!url) {
    throw new Error("LEARNING_DATABASE_URL is required for e-learning.");
  }
  // Prefer Neon pooler URL in production. Drop channel_binding if the runtime
  // struggles with it — it can add handshake latency on some hosts.
  const connectionUrl = url.replace(/([?&])channel_binding=require&?/, "$1").replace(/[?&]$/, "");
  const client = postgres(connectionUrl, {
    max: isServerless ? 5 : 10,
    idle_timeout: 20,
    max_lifetime: 60 * 5,
    connect_timeout: 8,
    prepare: false,
    // Faster failure than hanging the post-login dashboard.
    connection: {
      application_name: "elearningguru",
    },
  });
  cached = drizzle(client, { schema });
  return cached;
}

/** Server-only client for the existing e-learning Neon database. */
export const learningDb = new Proxy({} as LearningDb, {
  get(_target, prop, receiver) {
    const db = connect();
    const value = Reflect.get(db, prop, receiver);
    return typeof value === "function" ? value.bind(db) : value;
  },
});
