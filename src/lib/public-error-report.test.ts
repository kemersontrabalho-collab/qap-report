import { describe, expect, it, vi } from "vitest";

const insert = vi.hoisted(() => vi.fn().mockResolvedValue({ error: null }));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: { from: () => ({ insert }) },
}));
import { logError } from "./monitoring.server";
import { publicErrorDiagnostics } from "./public-error-report";

describe("public error diagnostics", () => {
  it("never persists addresses from any public text field", async () => {
    const address = "Rua das Flores, 123, Porto Alegre";
    const report = {
      category: "frontend" as const,
      severity: "error" as const,
      message: address,
      stack: address,
      route: address,
      userAgent: address,
      metadata: { filename: address, name: address, mechanism: address, line: 12 },
    };
    await logError(publicErrorDiagnostics(report));
    const persisted: unknown = insert.mock.calls.at(-1)?.[0];
    expect(persisted).toEqual(expect.objectContaining({
      message: "Client error report", stack: null, route: null, user_agent: null,
      metadata: { mechanism: "manual", line: 12 },
    }));
    expect(JSON.stringify(persisted)).not.toContain(address);
  });

  it("retains only recognized diagnostic types and numeric measurements", () => {
    expect(publicErrorDiagnostics({
      category: "frontend", severity: "warning",
      metadata: { mechanism: "window.onerror", line: 42, col: 8 },
    })).toEqual(expect.objectContaining({
      message: "Unhandled browser error",
      metadata: { mechanism: "window.onerror", line: 42, col: 8 },
    }));
    expect(publicErrorDiagnostics({
      category: "performance", severity: "warning",
      metadata: { duration: 3500, line: -1, col: Infinity },
    })).toEqual(expect.objectContaining({
      message: "Client performance report", metadata: { mechanism: "manual", duration: 3500 },
    }));
  });
});