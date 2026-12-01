import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  timeout: 90_000,
  use: {
    baseURL: "http://localhost:3100",
    ...devices["Pixel 7"],
    launchOptions: { args: ["--use-fake-ui-for-media-stream", "--autoplay-policy=no-user-gesture-required"] },
  },
  webServer: [
    { command: "node e2e/fake-sarvam.mjs", port: 4010, reuseExistingServer: true },
    {
      command: "pnpm dev --port 3100",
      url: "http://localhost:3100",
      reuseExistingServer: true,
      timeout: 120_000,
      env: {
        SARVAM_BASE_URL: "http://127.0.0.1:4010",
        SARVAM_API_KEY: "e2e-fake",
        // Test Postgres (see README: `pnpm db:test`), recordings in a throwaway folder.
        DATABASE_URL: process.env.E2E_DATABASE_URL ?? "postgres://bolpao:bolpao@localhost:54329/bolpao",
        RECORDINGS_DIR: "/tmp/bolpao-e2e-recordings",
      },
    },
  ],
});
