import { describe, expect, test } from "vitest";

import { cadastroAttemics, cargaCentral, montarLead, type LeadSimulacao } from "./registro.server";

const lead: LeadSimulacao = {
  ref: "00000000-0000-4000-8000-000000000003",
  nome: "Teste Mock",
  whatsapp: "(11) 90000-0001",
  telefoneE164: "+5511900000001",
  origem: "Site Adamas Capital",
  pontoDeConversao: "Home / Hero",
  segmento: "imoveis",
  categoria: "Imóveis",
  tipoSimulacao: "credito",
  creditoPretendido: 500_000,
  parcelaPretendida: null,
  interesseParcelaReduzida: null,
  fase: "novos",
  ordem: "taxa",
  estado: "resultados",
  gruposAnalisados: 21,
  oportunidades: [
    {
      mesesRestantes: 200,
      taxaAdm: 14.5,
      ritmo: 0.42,
      parcelaEstimada: 2862.5,
      administradora: "Adm X",
      grupo: "123",
      creditoMedio: 480_000,
    },
  ],
  possivelMulticotas: false,
  dataBase: "2026-09-01",
  rastreamento: { utm_source: "google" },
  enviadoEm: "2026-12-21T14:00:00.000Z",
};

describe("cadastro do Attemics", () => {
  test("leva os campos pedidos, com a origem interna da condição", () => {
    const linhas = Object.fromEntries(cadastroAttemics(lead).linhas);
    expect(linhas).toMatchObject({
      Origem: "Site Adamas Capital",
      "Ponto de conversão": "Home / Hero",
      Categoria: "Imóveis",
      "Tipo de simulação": "Valor do crédito",
      "Grupos analisados": "21",
      "Possível operação multicotas": "Não",
      "Referência da simulação": lead.ref,
      utm_source: "google",
      "Data/hora": "21/12/2026, 11:00",
    });
    expect(linhas["Crédito pretendido"]).toMatch(/500\.000/);
    expect(linhas["Oportunidades selecionadas"]).toMatch(
      /200 meses · taxa 14,5% .*Adm X, grupo 123/,
    );
  });
});

describe("sistema central", () => {
  test("mantém o formato do formulário de contato e acrescenta a simulação", () => {
    const carga = cargaCentral({ ...lead, estado: "estruturar", possivelMulticotas: true });
    expect(carga).toMatchObject({
      nome: "Teste Mock",
      telefone: "(11) 90000-0001",
      interesse: "operacao-estruturada",
      origem: "site",
      contexto: {
        origem: "home",
        ferramenta: "simulador-home",
        segmento: "imoveis",
        credito: 500_000,
      },
    });
    expect(carga.simulacao.ref).toBe(lead.ref);
  });
});

describe("montarLead", () => {
  test("acima do teto do motor não consulta e marca multicotas", async () => {
    const l = await montarLead({
      ref: lead.ref,
      nome: "Teste Mock",
      whatsapp: "(11) 90000-0001",
      filtro: { segmento: "imoveis", credito: 80_000_000, fase: "novos", ordem: "taxa" },
      rastreamento: {},
    });
    expect(l).toMatchObject({
      estado: "acima-do-limite",
      possivelMulticotas: true,
      gruposAnalisados: 0,
    });
  });
});
