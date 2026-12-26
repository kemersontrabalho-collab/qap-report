import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": new URL("./src", import.meta.url).pathname } },
  test: {
    environment: "node",
    include: ["src/lib/public-error-report.test.ts", "src/lib/monitoring.redact.test.ts", "src/lib/coupon-code.test.ts", "src/lib/notifications-security.test.ts", "src/lib/selected-security-database.test.ts"],
    maxWorkers: 2,
  },
});