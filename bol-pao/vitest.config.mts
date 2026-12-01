import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  resolve: { tsconfigPaths: true },
  test: {
    env: loadEnv("test", process.cwd(), ""),
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      exclude: [
        "src/**/__tests__/**",
        "src/app/**/page.tsx",
        "src/app/layout.tsx",
        "src/app/manifest.ts",
        // Browser glue (mic, speakers, React views): exercised by Playwright e2e, not unit tests.
        "src/audio/browserMic.ts",
        "src/hooks/use*.ts",
        "src/features/**/use*.ts",
        "src/features/**/*View.tsx",
      ],
      thresholds: { statements: 80, branches: 70, functions: 80, lines: 80 },
    },
  },
});
