import { afterEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_DATABASE_URL, DEFAULT_RECORDINGS_DIR, getServerEnv } from "@/lib/env";

describe("getServerEnv", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("starts without any env: no voice key, default database and recordings folder", () => {
    vi.stubEnv("SARVAM_API_KEY", "");
    vi.stubEnv("DATABASE_URL", "");
    vi.stubEnv("RECORDINGS_DIR", "");
    expect(getServerEnv()).toEqual({
      sarvamApiKey: null,
      databaseUrl: DEFAULT_DATABASE_URL,
      recordingsDir: DEFAULT_RECORDINGS_DIR,
    });
  });

  it("uses the values that are set", () => {
    vi.stubEnv("SARVAM_API_KEY", "sk");
    vi.stubEnv("DATABASE_URL", "postgres://u:p@db:5432/x");
    vi.stubEnv("RECORDINGS_DIR", "/data/rec");
    expect(getServerEnv()).toEqual({ sarvamApiKey: "sk", databaseUrl: "postgres://u:p@db:5432/x", recordingsDir: "/data/rec" });
  });
});
