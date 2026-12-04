import { describe, it, expect, vi } from "vitest";
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: {} }));
import { redactPII } from "./monitoring.server";
describe("redactPII", () => {
  it("remove emails de texto e metadados", () => {
    expect(redactPII("falha para joao@x.com")).toBe("falha para [email]");
    expect(redactPII({ a: ["b@c.org"], n: 1 })).toEqual({ a: ["[email]"], n: 1 });
  });
});
describe("redactPII dados pessoais e chaves perigosas", () => {
  it("remove telefone, CPF e CEP", () => {
    expect(redactPII("tel (11) 98765-4321 cpf 123.456.789-09 cep 01234-567")).toBe(
      "tel [telefone] cpf [cpf] cep [cep]",
    );
  });
  it("descarta __proto__ e constructor", () => {
    const input = JSON.parse('{"a":{"__proto__":{"x":1},"constructor":2,"ok":3}}');
    const out = redactPII(input) as { a: Record<string, unknown> };
    expect(Object.keys(out.a)).toEqual(["ok"]);
    expect(Object.getPrototypeOf(out.a)).toBeNull();
  });
});
