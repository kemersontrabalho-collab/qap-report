import { describe, expect, it } from "vitest";
import { hasLifetimeAccess } from "./subscription-access";

describe("acesso vitalício já concedido", () => {
  it("dispensa nova ativação, mesmo sem código ou pagamento registrado", () => {
    expect(hasLifetimeAccess({ isPremium: true, subscription: { plan: "vitalicio", status: "active" } })).toBe(true);
    expect(hasLifetimeAccess({ isPremium: true, subscription: { plan: "vitalicio", status: "canceled" } })).toBe(true);
  });

  it("não trata outros planos ou acesso negado como vitalício", () => {
    expect(hasLifetimeAccess({ isPremium: false, subscription: { plan: "vitalicio", status: "active" } })).toBe(false);
    expect(hasLifetimeAccess({ isPremium: true, subscription: { plan: "mensal", status: "active" } })).toBe(false);
    expect(hasLifetimeAccess({ isPremium: true, subscription: { plan: "vitalicio", status: "expired" } })).toBe(false);
    expect(hasLifetimeAccess(undefined)).toBe(false);
  });
});