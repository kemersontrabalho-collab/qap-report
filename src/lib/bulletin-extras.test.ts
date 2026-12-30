import { describe, expect, it } from "vitest";

import {
  ROLE_LABEL,
  localLegalChecks,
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

describe("fundamentação do uso de algemas", () => {
  it("exige justificativa concreta e orienta pelo Decreto nº 8.858/2016", () => {
    const checks = localLegalChecks(
      "O uso de algemas foi empregado nos termos da Súmula Vinculante 11.",
    );
    const issue = checks.find((check) => check.id === "algemas");
    expect(issue).toBeDefined();
    expect(issue?.suggestion).toContain("Decreto nº 8.858/2016");
    expect(issue?.suggestion).toContain("Súmula Vinculante 11");
    expect(issue?.suggestion).toContain("por escrito");
  });

  it("não aponta falta de fundamentação quando a resistência foi relatada", () => {
    const checks = localLegalChecks(
      "O uso de algemas foi empregado diante da resistência do autor, com a excepcionalidade justificada por escrito.",
    );
    expect(checks.some((check) => check.id === "algemas")).toBe(false);
  });
});
