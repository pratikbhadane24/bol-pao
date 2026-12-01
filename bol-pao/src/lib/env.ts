/**
 * Server configuration. Everything has a safe default so the app starts with no .env at all:
 * the database defaults to the docker-compose Postgres, and a missing SARVAM_API_KEY only
 * disables voice features with a "key not set" message.
 */
export const DEFAULT_DATABASE_URL = "postgres://bolpao:bolpao@localhost:5432/bolpao";
export const DEFAULT_RECORDINGS_DIR = "./data/recordings";

export interface ServerEnv {
  readonly sarvamApiKey: string | null;
  readonly databaseUrl: string;
  readonly recordingsDir: string;
}

const read = (name: string): string | null => process.env[name] || null;

export function getServerEnv(): ServerEnv {
  return {
    sarvamApiKey: read("SARVAM_API_KEY"),
    databaseUrl: read("DATABASE_URL") ?? DEFAULT_DATABASE_URL,
    recordingsDir: read("RECORDINGS_DIR") ?? DEFAULT_RECORDINGS_DIR,
  };
}
