import "server-only";
import postgres from "postgres";
import { getServerEnv } from "@/lib/env";

export type Sql = ReturnType<typeof postgres>;

let cached: Sql | null = null;

export function getDb(): Sql {
  if (!cached) {
    // Keep numeric columns as strings (mappers convert), and dates as Date (mappers convert to ISO).
    cached = postgres(getServerEnv().databaseUrl, { max: 5, onnotice: () => undefined });
  }
  return cached;
}
