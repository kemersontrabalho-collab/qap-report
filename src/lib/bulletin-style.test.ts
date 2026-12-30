import { describe, expect, it } from "vitest";
import {
  NARRATIVE_OPENINGS,
  narrativeOpeningDirective,
  selectNarrativeOpening,
} from "./bulletin-style";

describe("variação da abertura dos históricos", () => {
  it("seleciona aberturas diferentes ao longo da faixa de sorteio", () => {
    const selected = [0, 0.17, 0.34, 0.51, 0.68, 0.85].map(selectNarrativeOpening);
    expect(new Set(selected.map((opening) => opening.id)).size).toBe(NARRATIVE_OPENINGS.length);
    expect(selected.map((opening) => opening.id)).toEqual([
      "fato",
      "guarnicao",
      "tempo",
      "local",
      "atendimento",
      "constatacao",
    ]);
  });

  it("limita valores extremos e mantém a instrução de fidelidade aos fatos", () => {
    expect(selectNarrativeOpening(-1).id).toBe("fato");
    expect(selectNarrativeOpening(1).id).toBe("constatacao");
    expect(selectNarrativeOpening(Number.NaN).id).toBe("fato");
    expect(narrativeOpeningDirective(0.34)).toContain("não copie reticências");
    expect(narrativeOpeningDirective(0.34)).toContain("data e a hora informadas");
  });
});
