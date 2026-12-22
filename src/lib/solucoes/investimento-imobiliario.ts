import { formatarValor } from "@/lib/conteudo";
import { BCB_INSTITUICOES, DUVIDAS, LEI } from "@/lib/duvidas";
import type { Link, Solucao } from "@/lib/solucoes/tipos";

/**
 * Texto da página /investimento-imobiliario (desenho em
 * docs/superpowers/specs/2026-12-22-investimento-imobiliario-design.md).
 *
 * Regras de redação: as de `src/lib/solucoes/tipos.ts`. Esta página aprofunda o tema
 * "patrimônio" das perguntas frequentes e não repete as respostas de lá: aponta para
 * elas. O exemplo é hipotético, não cita mês de contemplação nem valor de lance, e a
 * carta e a parcela ficam iguais em todas as fases (decisão do Michel, 22/12/2026).
 */

/** Números do exemplo; a parcela bate com `calcularConta` (teste). */
export const EXEMPLO = { carta: 300_000, prazo: 180, taxaAdmPct: 20, parcela: 2_000 } as const;

/** Aluguel e despesas do exemplo: suposições para ilustrar a conta, não dado de mercado. */
const ALUGUEL = 1_500;
const DESPESAS = 300;
const LIQUIDO = ALUGUEL - DESPESAS;
const COMPLEMENTO = EXEMPLO.parcela - LIQUIDO;

const r$ = formatarValor;

/** Link para uma resposta da página de perguntas, com a própria pergunta como rótulo. */
function pergunta(id: string, rotulo?: string): Link {
  const duvida = DUVIDAS.find((d) => d.id === id);
  if (!duvida) throw new Error(`Pergunta inexistente: ${id}`);
  return { href: `/perguntas-frequentes#${id}`, rotulo: rotulo ?? duvida.pergunta };
}

export const INVESTIMENTO_IMOBILIARIO: Solucao = {
  rotulo: "Soluções",
  h1: "Investimento imobiliário com consórcio",
  resposta:
    "Investir em imóveis com consórcio é usar o crédito de um consórcio imobiliário para comprar, sem juros, um imóvel destinado a aluguel ou à formação de patrimônio. Faz sentido para quem pode esperar a contemplação e paga as parcelas sem depender do aluguel.",
  acoes: [
    { href: "/#simulador", rotulo: "Simular um consórcio" },
    { href: "#contato", rotulo: "Falar com um especialista" },
  ],
  secoes: [
    {
      id: "o-que-e",
      rotulo: "O que é",
      titulo: "O consórcio como estratégia de patrimônio",
      blocos: [
        {
          tipo: "paragrafo",
          texto:
            "No consórcio, um grupo de pessoas paga parcelas mensais a um fundo comum, administrado por uma administradora autorizada pelo Banco Central. A cada assembleia, parte dos participantes é contemplada, por sorteio ou por lance, e recebe o crédito para fazer a compra.",
        },
        {
          tipo: "paragrafo",
          texto:
            "No investimento imobiliário, essa carta é usada para comprar um imóvel que vai gerar renda de aluguel ou compor o patrimônio da família. O custo é a taxa de administração, diluída nas parcelas, e não juros sobre um empréstimo.",
        },
        {
          tipo: "paragrafo",
          texto:
            "A Adamas Capital não administra consórcios nem vende imóveis. Como assessoria multimarca, compara grupos de diferentes administradoras credenciadas e acompanha o cliente em cada etapa.",
        },
      ],
    },
    {
      id: "como-funciona",
      rotulo: "Como funciona",
      titulo: "Do planejamento ao imóvel alugado",
      blocos: [
        {
          tipo: "passos",
          itens: [
            {
              titulo: "Orçamento e reserva",
              texto:
                "Defina quanto cabe por mês sem contar com o aluguel e guarde à parte uma reserva para imprevistos.",
            },
            {
              titulo: "Crédito e grupo",
              texto:
                "Escolha o valor do crédito e o grupo comparando taxa de administração, prazo, fundo de reserva e histórico de contemplações.",
            },
            {
              titulo: "Parcelas até a contemplação",
              texto:
                "Até ser contemplado, você paga as parcelas com o seu orçamento. Não há data certa para a contemplação.",
            },
            {
              titulo: "Sorteio ou lance",
              texto:
                "A contemplação acontece por sorteio ou por lance. O lance pode antecipá-la, mas não a assegura.",
            },
            {
              titulo: "Compra do imóvel",
              texto:
                "Com a carta, você escolhe o imóvel. Antes de liberar o crédito, a administradora analisa a sua capacidade de pagamento, o imóvel e a documentação; em geral, o imóvel fica como garantia até a quitação.",
            },
            {
              titulo: "Locação",
              texto:
                "Alugado, o imóvel passa a gerar receita, que pode cobrir parte da parcela ou, conforme os valores, a parcela inteira.",
            },
            {
              titulo: "Próximas cotas",
              texto:
                "Com o orçamento em ordem, uma nova cota dá início ao próximo imóvel. Uma reserva formada ao longo do tempo pode virar lance nessa nova cota.",
            },
          ],
        },
      ],
    },
    {
      id: "para-quem",
      rotulo: "Para quem é",
      titulo: "Quando faz sentido, e quando não faz",
      blocos: [
        {
          tipo: "colunas",
          colunas: [
            {
              titulo: "Faz sentido para quem",
              itens: [
                "quer construir patrimônio em imóveis no médio e no longo prazo",
                "pode pagar as parcelas com o próprio orçamento, sem depender do aluguel",
                "tem uma reserva para imprevistos, além do dinheiro das parcelas",
                "prefere não pagar juros e aceita esperar pela contemplação",
                "tem recursos aplicados e quer usar parte deles como lance",
              ],
            },
            {
              titulo: "Não é indicado para quem",
              itens: [
                "precisa do imóvel em uma data certa",
                "não tem reserva de emergência",
                "depende do aluguel para pagar as parcelas desde o início",
                "compromete com as parcelas um dinheiro que pode faltar",
                "procura um retorno certo e rápido",
              ],
            },
          ],
        },
      ],
    },
    {
      id: "custos",
      rotulo: "Custos",
      titulo: "O que entra na conta",
      blocos: [
        {
          tipo: "termos",
          itens: [
            {
              termo: "Taxa de administração",
              texto:
                "Remuneração da administradora: um percentual do crédito, diluído nas parcelas. Cada grupo tem a sua.",
              link: pergunta("taxa-de-administracao", "O que é taxa de administração"),
            },
            {
              termo: "Fundo de reserva",
              texto: "Contribuição prevista em alguns contratos para proteger o grupo.",
              link: pergunta("fundo-de-reserva", "O que é fundo de reserva"),
            },
            {
              termo: "Seguro",
              texto: "Quando o contrato prevê, um seguro é somado à parcela.",
            },
            {
              termo: "Reajustes",
              texto:
                "O crédito e as parcelas são corrigidos periodicamente por um índice definido em contrato.",
              link: pergunta("reajuste-da-parcela", "Como funcionam os reajustes"),
            },
            {
              termo: "Custos da compra",
              texto:
                "ITBI, escritura e registro do imóvel, que entram no planejamento além do valor da carta.",
            },
            {
              termo: "Custos do imóvel",
              texto:
                "Condomínio, IPTU, manutenção e os meses sem inquilino, que reduzem a renda líquida do aluguel.",
            },
          ],
        },
      ],
    },
    {
      id: "exemplo",
      rotulo: "Exemplo",
      titulo: "Um plano completo, fase a fase",
      blocos: [
        {
          tipo: "paragrafo",
          texto: `Um exemplo hipotético, para mostrar como a conta muda em cada fase: crédito de ${r$(EXEMPLO.carta)} em ${EXEMPLO.prazo} meses, com taxa de administração de ${EXEMPLO.taxaAdmPct}%. O total do plano é de ${r$(EXEMPLO.parcela * EXEMPLO.prazo)}, e a parcela, de ${r$(EXEMPLO.parcela)}.`,
        },
        {
          tipo: "tabela",
          legenda: "Exemplo hipotético, em valores de hoje",
          cabecalho: ["Fase", "O que acontece", "Do seu orçamento, por mês"],
          linhas: [
            [
              "Até a contemplação",
              "Você paga as parcelas. Ainda não há imóvel nem aluguel.",
              r$(EXEMPLO.parcela),
            ],
            [
              "Contemplação",
              `Por sorteio, ou por lance com recursos próprios escolhendo encurtar o prazo. A carta de ${r$(EXEMPLO.carta)} fica disponível para a compra.`,
              r$(EXEMPLO.parcela),
            ],
            [
              "Compra",
              "Você escolhe o imóvel, a administradora faz a análise e o crédito paga o vendedor. ITBI, escritura e registro entram no orçamento à parte.",
              r$(EXEMPLO.parcela),
            ],
            [
              "Imóvel alugado",
              `Aluguel de ${r$(ALUGUEL)}, menos ${r$(DESPESAS)} de despesas e reservas para meses vagos, manutenção e impostos: ${r$(LIQUIDO)} líquidos para a parcela de ${r$(EXEMPLO.parcela)}.`,
              r$(COMPLEMENTO),
            ],
          ],
          nota: "Sem fundo de reserva, seguro ou reajustes. Aluguel e despesas são suposições para ilustrar a conta, não uma estimativa de mercado; os números de um grupo real são os do contrato.",
        },
        {
          tipo: "paragrafo",
          texto: `Neste exemplo, o desembolso mensal é de ${r$(EXEMPLO.parcela)} até a locação e de ${r$(COMPLEMENTO)} depois dela. Ao fim do plano, com a cota quitada, o aluguel líquido inteiro passa a ser renda. Se o imóvel ficar vago, a parcela inteira volta a sair do seu orçamento: por isso o plano precisa caber sem o aluguel.`,
        },
      ],
    },
    {
      id: "dados-atuais",
      rotulo: "Dados atuais",
      titulo: "O que os grupos mostram hoje",
      blocos: [
        {
          tipo: "paragrafo",
          texto:
            "Para comparar o exemplo com o mercado, veja o que os grupos novos de imóveis mostram hoje para o mesmo crédito, a partir dos dados públicos do Banco Central.",
        },
        { tipo: "dados-do-mercado" },
      ],
    },
    {
      id: "comparacao",
      rotulo: "Comparação",
      titulo: "Consórcio, financiamento ou compra à vista",
      blocos: [
        {
          tipo: "tabela",
          legenda: "Comparação geral entre as três formas de comprar",
          cabecalho: ["", "Consórcio", "Financiamento", "À vista"],
          linhas: [
            [
              "Juros",
              "Não há. O custo é a taxa de administração e, quando previstos, fundo de reserva e seguro.",
              "Há juros sobre o valor emprestado, além de seguros e tarifas.",
              "Não há.",
            ],
            [
              "Entrada",
              "Não é exigida. O lance é opcional.",
              "Em geral, é exigida.",
              "O valor total.",
            ],
            [
              "Quando você tem o imóvel",
              "Depois da contemplação, sem data certa.",
              "Logo após a aprovação do crédito.",
              "De imediato.",
            ],
            [
              "Seu dinheiro",
              "Pode continuar aplicado, com parte dele usada como lance.",
              "Parte vai para a entrada.",
              "Sai de uma vez da aplicação; o retorno passa a vir do aluguel.",
            ],
            [
              "Para quem serve",
              "Quem pode esperar e quer planejar a compra.",
              "Quem precisa do imóvel agora e aceita pagar juros.",
              "Quem tem o valor e não quer esperar.",
            ],
          ],
          nota: "Comparação geral. As condições de cada contrato, banco e grupo mudam a conta.",
        },
      ],
    },
    {
      id: "riscos",
      rotulo: "Riscos",
      titulo: "Os riscos e como reduzi-los",
      blocos: [
        {
          tipo: "riscos",
          itens: [
            {
              risco: "Contemplação depois do esperado",
              cuidado:
                "Monte o plano para funcionar mesmo que a contemplação demore, e reserve para lance só o dinheiro que pode ficar parado.",
            },
            {
              risco: "Reajuste das parcelas",
              cuidado:
                "Deixe folga no orçamento: a parcela acompanha a atualização do valor do bem.",
            },
            {
              risco: "Meses sem inquilino",
              cuidado:
                "Inclua vacância, manutenção e impostos na conta e mantenha reserva para pagar a parcela sem o aluguel.",
            },
            {
              risco: "Valorização abaixo do planejado",
              cuidado:
                "Escolha o imóvel pela renda e pela procura de locação na região, não pela expectativa de valorização.",
            },
            {
              risco: "Liquidez do imóvel",
              cuidado:
                "Vender um imóvel leva tempo e tem custos. Planeje como quem vai mantê-lo por muitos anos.",
            },
            {
              risco: "Concentração",
              cuidado:
                "Várias cotas ao mesmo tempo multiplicam os compromissos. Amplie o patrimônio em sequência, dentro do orçamento.",
            },
            {
              risco: "Instituição não autorizada",
              cuidado:
                "Confirme no Banco Central que a administradora é autorizada e leia o contrato antes de assinar.",
            },
          ],
        },
      ],
    },
    {
      id: "como-a-adamas-ajuda",
      rotulo: "Como a Adamas ajuda",
      titulo: "Estratégia antes do contrato",
      blocos: [
        {
          tipo: "termos",
          itens: [
            {
              termo: "Diagnóstico",
              texto:
                "Entendemos seus objetivos, seu orçamento e seu prazo para avaliar se o consórcio faz sentido e em qual valor.",
            },
            {
              termo: "Comparação",
              texto:
                "Comparamos grupos de diferentes administradoras credenciadas, com o apoio do Radar de grupos e dos dados públicos do Banco Central.",
            },
            {
              termo: "Estruturação",
              texto:
                "Desenhamos a estratégia: valor do crédito, número de cotas, uso de lance e sequência das aquisições.",
            },
            {
              termo: "Acompanhamento",
              texto:
                "Cuidamos da documentação, do relacionamento com a administradora e do acompanhamento da operação.",
            },
          ],
        },
        { tipo: "links", itens: [{ href: "#contato", rotulo: "Conversar com um especialista" }] },
      ],
    },
    {
      id: "respostas-rapidas",
      rotulo: "Respostas rápidas",
      titulo: "Perguntas relacionadas",
      blocos: [
        {
          tipo: "links",
          itens: [
            pergunta("construir-patrimonio"),
            pergunta("aluguel-paga-parcela"),
            pergunta("a-vista-ou-consorcio"),
            pergunta("mais-de-um-imovel"),
            pergunta("quanto-por-mes"),
            pergunta("riscos"),
            pergunta("lance"),
            pergunta("carta-contemplada"),
          ],
        },
      ],
    },
  ],
  fontes: [
    { href: LEI, rotulo: "Lei 11.795/2008, que regula o sistema de consórcios" },
    BCB_INSTITUICOES,
  ],
  servico: {
    nome: "Assessoria em investimento imobiliário com consórcio",
    tipo: "Assessoria em investimento imobiliário com consórcio",
  },
};
