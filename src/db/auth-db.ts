import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import * as authSchema from "@/src/db/auth-schema";

const url = process.env.LEARNING_DATABASE_URL?.trim();
const client = postgres(url || "postgres://localhost/unused", {
  max: 1,
  prepare: false,
});

export const authDb = drizzle(client, { schema: authSchema });
export { authSchema };
