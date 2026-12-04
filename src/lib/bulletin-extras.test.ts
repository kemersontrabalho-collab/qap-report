import { describe, expect, it } from "vitest";

import {
  ROLE_LABEL,
  partyLine,
  partiesToText,
  type PartyRole,
} from "./bulletin-extras";

describe("categoria Abordado nos envolvidos", () => {
  it("existe como papel com rótulo Abordado", () => {
    expect(ROLE_LABEL.abordado).toBe("Abordado");
    expect(Object.keys(ROLE_LABEL)).toContain("abordado");
  });

  it("mantém os demais papéis já em uso", () => {
    expect(Object.keys(ROLE_LABEL).sort()).toEqual(
      ["abordado", "autor", "condutor", "outro", "testemunha", "vitima"].sort(),
    );
  });

  it("formata o envolvido abordado com seus documentos", () => {
    const line = partyLine({
      id: "1",
      role: "abordado" as PartyRole,
      name: "João da Silva",
      rg: "1234567",
    });
    expect(line).toBe("Abordado: João da Silva — RG 1234567");
  });

  it("inclui o abordado no texto enviado à IA", () => {
    const text = partiesToText([
      { id: "1", role: "abordado" as PartyRole, name: "João da Silva" },
      { id: "2", role: "vitima", name: "Maria Souza" },
    ]);
    expect(text).toBe("• Abordado: João da Silva\n• Vítima: Maria Souza");
  });
});
