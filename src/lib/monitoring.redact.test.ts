import { describe, it, expect, vi } from "vitest";
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: {} }));
import { redactPII } from "./monitoring.server";
describe("redactPII", () => {
  it("remove emails de texto e metadados", () => {
    expect(redactPII("falha para joao@x.com")).toBe("falha para [email]");
    expect(redactPII({ a: ["b@c.org"], n: 1 })).toEqual({ a: ["[email]"], n: 1 });
  });
});
