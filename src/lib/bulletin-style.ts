export const NARRATIVE_OPENINGS = [
  {
    id: "fato",
    instruction: 'Comece pela natureza do fato, por exemplo: "Trata-se de ocorrência de ...".',
  },
  {
    id: "guarnicao",
    instruction:
      'Comece pela equipe, por exemplo: "A guarnição ... foi acionada para atender ...", somente se o acionamento estiver informado.',
  },
  {
    id: "tempo",
    instruction:
      'Comece pela referência temporal, por exemplo: "Em [data e hora], a guarnição ...", usando apenas a data e a hora informadas.',
  },
  {
    id: "local",
    instruction:
      'Comece pelo local, por exemplo: "No endereço [local da ocorrência], a guarnição ...", sem inventar deslocamento ou constatações.',
  },
  {
    id: "atendimento",
    instruction:
      'Comece pela finalidade do atendimento, por exemplo: "O atendimento da ocorrência de ... foi realizado pela guarnição ...", sem acrescentar fatos.',
  },
  {
    id: "constatacao",
    instruction:
      'Comece por uma constatação informada, por exemplo: "Durante o atendimento, a guarnição constatou ...", somente se essa constatação estiver no relato.',
  },
] as const;

export function selectNarrativeOpening(randomValue: number) {
  const normalized = Number.isFinite(randomValue)
    ? Math.min(1 - Number.EPSILON, Math.max(0, randomValue))
    : 0;
  return (
    NARRATIVE_OPENINGS[Math.floor(normalized * NARRATIVE_OPENINGS.length)] ?? NARRATIVE_OPENINGS[0]
  );
}

export function narrativeOpeningDirective(randomValue: number): string {
  const opening = selectNarrativeOpening(randomValue);
  return `ABERTURA DESTA GERAÇÃO: ${opening.instruction} Varie o vocabulário em relação a fórmulas repetitivas, mantenha a identificação clara do fato logo no início e não copie reticências, colchetes ou exemplos como se fossem fatos.`;
}
