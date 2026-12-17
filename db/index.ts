import "server-only";

import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import * as schema from "./schema";

/**
 * Pool through Supabase transaction pooler (port 6543):
 * `prepare: false` avoids prepared-statement collisions across pooled
 * connections. Global singleton prevents dev hot-reload connection leaks.
 */
const globalForDb = globalThis as unknown as {
  __crystalPeoplePgClient?: ReturnType<typeof postgres>;
};

const client =
  globalForDb.__crystalPeoplePgClient ??
  postgres(process.env.DATABASE_URL!, {
    prepare: false,
    max: 10,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__crystalPeoplePgClient = client;
}

export const db = drizzle(client, { schema });

export type Database = typeof db;
