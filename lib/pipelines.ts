export const PIPELINES = {
  RENTAL: { name: "Locação", lost: "Perdido", stages: ["Novo contato", "Qualificação", "Visita agendada", "Visitou", "Ficha e documentos", "Análise do cadastro", "Contrato", "Chaves entregues"] },
  SALE: { name: "Venda de imóveis", lost: "Perdido", stages: ["Novo contato", "Qualificação", "Visita agendada", "Visitou", "Proposta", "Negociação", "Documentação e financiamento", "Escritura / contrato"] },
  LAND: { name: "Venda de lotes", lost: "Perdido", stages: ["Novo contato", "Atendimento", "Visita ao loteamento", "Reserva", "Proposta", "Contrato"] },
  ACQUISITION: { name: "Captação", lost: "Não captado", stages: ["Contato do proprietário", "Avaliação", "Documentação do imóvel", "Autorização assinada", "Imóvel na carteira"] },
} as const;
export type PipelineKey = keyof typeof PIPELINES;
export const FOLLOWUP_DAYS = Number(process.env.FOLLOWUP_DAYS ?? 3);
