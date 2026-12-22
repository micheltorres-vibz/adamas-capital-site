import { useEffect, useState } from "react";

import { CHAVE_SESSAO_LEAD, type LeadDaSessao } from "@/lib/leads/simulacao";

export const FALHAS = {
  erro: "Não foi possível registrar agora. Tente de novo.",
  espera: "Não registrado: muitos envios em pouco tempo. Tente de novo em alguns minutos.",
  limite:
    "Não registrado: você atingiu o limite de cartas por pedido. Informe esta referência ao especialista.",
};

export type EstadoDoInteresse = "enviando" | "ok" | keyof typeof FALHAS;

function lerLead(): LeadDaSessao | null {
  try {
    return JSON.parse(sessionStorage.getItem(CHAVE_SESSAO_LEAD) ?? "null") as LeadDaSessao | null;
  } catch {
    return null;
  }
}

/**
 * Contato e interesses desta sessão. Fica na página, e não na lista: a lista recomeça a cada
 * filtro, e um envio em curso não pode se perder com ela.
 */
export function useInteresses() {
  const [interesses, setInteresses] = useState<Record<number, EstadoDoInteresse>>({});
  // Quem já deixou o contato (aqui ou na simulação da home) não o digita de novo.
  const [lead, setLead] = useState<LeadDaSessao | null>(null);
  useEffect(() => setLead(lerLead()), []);

  function guardarLead(novo: LeadDaSessao | null) {
    setLead(novo);
    try {
      if (novo) sessionStorage.setItem(CHAVE_SESSAO_LEAD, JSON.stringify(novo));
      else sessionStorage.removeItem(CHAVE_SESSAO_LEAD);
    } catch {
      /* sem armazenamento: vale só para esta visita à página */
    }
  }

  return {
    lead,
    guardarLead,
    interesses,
    marcar: (id: number, estado: EstadoDoInteresse) =>
      setInteresses((atual) => ({ ...atual, [id]: estado })),
    /** Outro contato é outro pedido: as cartas já marcadas podem ser enviadas de novo. */
    trocarContato() {
      guardarLead(null);
      setInteresses({});
    },
  };
}
