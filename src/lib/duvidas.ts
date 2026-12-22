import type { ItemBuscavel } from "@/lib/duvidas-busca";
import { PERGUNTAS } from "@/lib/quem-somos";
import { absoluteUrl, IDS } from "@/lib/seo";

/**
 * Perguntas e respostas da página /perguntas-frequentes. Daqui saem a página, o FAQPage, o
 * llms.txt e a busca.
 *
 * Regras de redação (docs/superpowers/specs/2026-12-21-duvidas-design.md, 5.2):
 * a `resposta` responde sozinha em até duas frases; exemplos numéricos são
 * hipotéticos e dizem isso; nada de dado de mercado, preço de carta, chance ou prazo
 * de contemplação; a Adamas nunca aparece como quem empresta, financia ou administra
 * consórcio. Regra legal só com fonte conferida (Lei 11.795/2008).
 *
 * Os ids são permanentes: viram âncoras (/perguntas-frequentes#id) e, no futuro, endereços de
 * páginas próprias. Não renomeie um id publicado.
 */

export type IdCategoria = "entendendo" | "custos" | "lances" | "cartas" | "patrimonio" | "adamas";

export type Bloco =
  | { tipo: "paragrafo"; texto: string }
  | { tipo: "lista"; itens: readonly string[] }
  | { tipo: "tabela"; legenda: string; linhas: readonly (readonly [string, string])[] };

/** Próximo passo: uma página (ou âncora) ou o contato com um assunto (até 60 caracteres). */
export type AcaoDuvida = { href: string; rotulo: string } | { contato: string; rotulo: string };

export type Duvida = {
  id: string;
  categoria: IdCategoria;
  pergunta: string;
  resposta: string;
  detalhe?: readonly Bloco[];
  /** Como o visitante diria, quando não está no texto. Só para a busca. */
  termos?: readonly string[];
  acao?: AcaoDuvida;
  /** Página que aprofunda o tema (ex.: um guia de solução), além da `acao`. */
  aprofundar?: { href: string; rotulo: string };
  fonte?: { href: string; rotulo: string };
};

export const CATEGORIAS: readonly { id: IdCategoria; nome: string; descricao: string }[] = [
  {
    id: "entendendo",
    nome: "Entendendo o consórcio",
    descricao: "Como funciona, quem participa e quando ele faz sentido.",
  },
  {
    id: "custos",
    nome: "Parcelas e custos",
    descricao: "O que compõe a parcela, os reajustes e o que acontece se você sair.",
  },
  {
    id: "lances",
    nome: "Lances e contemplação",
    descricao: "Sorteio, lance e o que muda depois de ser contemplado.",
  },
  {
    id: "cartas",
    nome: "Cartas contempladas",
    descricao: "Comprar, vender e verificar uma cota já contemplada.",
  },
  {
    id: "patrimonio",
    nome: "Consórcio para construir patrimônio",
    descricao: "Imóveis para renda, mais de uma cota e os riscos do caminho.",
  },
  {
    id: "adamas",
    nome: "Sobre a Adamas",
    descricao: "Quem somos e como trabalhamos.",
  },
];

export const LEI = "https://www.planalto.gov.br/ccivil_03/_ato2007-2010/2008/lei/l11795.htm";
const lei = (artigos: string) => ({ href: LEI, rotulo: `Lei 11.795/2008, ${artigos}` });
export const BCB_INSTITUICOES = {
  href: "https://www.bcb.gov.br/estabilidadefinanceira/encontreinstituicao",
  rotulo: "Banco Central: consulte se a instituição é autorizada",
};

const RADAR = "/radar-de-grupos";
const ESTOQUE_DE_CARTAS = {
  href: "/cartas-contempladas",
  rotulo: "Ver as cartas disponíveis",
};

const GUIA_IMOVEIS = {
  href: "/investimento-imobiliario",
  rotulo: "Guia de investimento imobiliário com consórcio",
};
const SIMULADOR = "/simulador-de-lance";

const PROPRIAS: readonly Duvida[] = [
  // Entendendo o consórcio
  {
    id: "o-que-e-consorcio",
    categoria: "entendendo",
    pergunta: "O que é consórcio e como funciona?",
    resposta:
      "Consórcio é um grupo de pessoas que contribui todo mês para um fundo comum, administrado por uma empresa autorizada pelo Banco Central, para comprar bens ou serviços. Em cada assembleia, parte do grupo é contemplada por sorteio ou lance e recebe o crédito.",
    detalhe: [
      {
        tipo: "paragrafo",
        texto:
          "Todos pagam até o fim do prazo, inclusive quem já foi contemplado: quem recebe o crédito cedo paga as parcelas restantes com o bem em mãos; quem é contemplado mais tarde terá pago boa parte do bem antes de recebê-lo.",
      },
      {
        tipo: "paragrafo",
        texto:
          "O que cada participante paga é um percentual do valor do bem. Por isso, parcelas e crédito são atualizados juntos, conforme o contrato.",
      },
    ],
    termos: ["como funciona", "autofinanciamento", "grupo de consorcio", "consorcio imobiliario"],
    acao: { href: RADAR, rotulo: "Comparar condições no Radar de grupos" },
    fonte: lei("arts. 2º e 22"),
  },
  {
    id: "consorcio-ou-financiamento",
    categoria: "entendendo",
    pergunta: "Qual a diferença entre consórcio e financiamento?",
    resposta:
      "No financiamento, o banco paga o bem agora e cobra juros sobre o valor emprestado. No consórcio não há juros, e o custo vem da taxa de administração e de outros encargos do contrato, mas o crédito só é liberado na contemplação, sem data certa.",
    detalhe: [
      { tipo: "paragrafo", texto: "Cada modalidade atende a um momento diferente:" },
      {
        tipo: "lista",
        itens: [
          "financiamento: para quem precisa do bem agora e aceita pagar juros por isso",
          "consórcio: para quem pode planejar a compra e aceita não saber exatamente quando será contemplado",
          "lance: encurta o caminho no consórcio para quem já tem parte do valor",
        ],
      },
      {
        tipo: "paragrafo",
        texto:
          "As duas coisas também se combinam: a lei permite usar o crédito do consórcio para quitar um financiamento do próprio contemplado, com a concordância da administradora.",
      },
    ],
    termos: ["financiar", "banco", "juros", "emprestimo", "financiamento imobiliario"],
    acao: { href: RADAR, rotulo: "Comparar condições no Radar de grupos" },
    fonte: lei("art. 22, § 3º"),
  },
  {
    id: "carta-de-credito",
    categoria: "entendendo",
    pergunta: "O que é carta de crédito?",
    resposta:
      "Carta de crédito é o valor que o consorciado contemplado recebe para comprar o bem ou contratar o serviço previsto no contrato. Ela corresponde ao valor do bem na data da contemplação, atualizado conforme as regras do grupo.",
    detalhe: [
      {
        tipo: "paragrafo",
        texto:
          "Em regra, o crédito não é entregue em dinheiro: a administradora paga diretamente o vendedor, depois de analisar o bem e as garantias. Enquanto não é usado, o crédito fica aplicado e rende para o contemplado.",
      },
    ],
    termos: ["carta", "valor do consorcio", "credito"],
    fonte: lei("art. 24"),
  },
  {
    id: "administradora-de-consorcio",
    categoria: "entendendo",
    pergunta: "O que é uma administradora de consórcio e quem fiscaliza?",
    resposta:
      "É a empresa que forma e administra os grupos: recebe as parcelas, realiza as assembleias e paga os créditos. Ela precisa de autorização do Banco Central, que normatiza e fiscaliza o setor.",
    detalhe: [
      {
        tipo: "paragrafo",
        texto:
          "Antes de contratar, confirme no serviço de consulta do Banco Central se a administradora é autorizada. A Adamas Capital não é administradora: é uma assessoria credenciada junto a diferentes administradoras, que compara as alternativas e acompanha o cliente.",
      },
    ],
    termos: ["banco central", "autorizada", "fiscalizacao", "confiavel", "regulamentado"],
    acao: { href: "/quem-somos", rotulo: "Conhecer a Adamas Capital" },
    fonte: BCB_INSTITUICOES,
  },
  {
    id: "assembleia",
    categoria: "entendendo",
    pergunta: "O que acontece em uma assembleia?",
    resposta:
      "Na assembleia geral ordinária, na periodicidade prevista no contrato, acontecem as contemplações por sorteio e lance e são apresentadas as contas do grupo. Assuntos fora da rotina são decididos em assembleia extraordinária.",
    detalhe: [
      {
        tipo: "paragrafo",
        texto:
          "Cada cota tem direito a um voto, e as decisões são tomadas por maioria simples. Não é preciso estar presente para concorrer ao sorteio, e muitas administradoras recebem as ofertas de lance pela internet ou pelo aplicativo.",
      },
    ],
    termos: ["reuniao", "votacao", "assembleia mensal"],
    fonte: lei("arts. 18 a 20"),
  },
  {
    id: "comprovar-renda",
    categoria: "entendendo",
    pergunta: "Preciso comprovar renda para contratar um consórcio?",
    resposta:
      "Para entrar no grupo, em geral não. A análise costuma acontecer na contemplação, quando a administradora verifica a capacidade de pagamento e as garantias antes de liberar o crédito.",
    detalhe: [
      {
        tipo: "paragrafo",
        texto:
          "Por isso, quem tem restrição no nome muitas vezes consegue contratar a cota, mas pode ter dificuldade para usar o crédito depois de contemplado. As exigências variam de uma administradora para outra e estão no contrato.",
      },
    ],
    termos: ["renda", "nome sujo", "negativado", "spc", "serasa", "analise de credito"],
    acao: { contato: "comprovar-renda", rotulo: "Falar com um especialista" },
  },
  {
    id: "quando-nao-fazer-consorcio",
    categoria: "entendendo",
    pergunta: "Quando o consórcio não é a melhor alternativa?",
    resposta:
      "Quando você precisa do bem em uma data certa e não tem recursos para um lance, ou quando a parcela pesa no orçamento até o fim do prazo. Nesses casos, outra modalidade ou outro momento podem ser mais adequados.",
    detalhe: [
      { tipo: "paragrafo", texto: "Vale reavaliar também se:" },
      {
        tipo: "lista",
        itens: [
          "a reserva de emergência ficaria comprometida para pagar as parcelas",
          "o plano só funciona com uma contemplação rápida",
          "não há margem no orçamento para os reajustes previstos no contrato",
        ],
      },
    ],
    termos: ["vale a pena", "desvantagens", "nao compensa", "quando evitar"],
    acao: { contato: "quando-nao-fazer-consorcio", rotulo: "Conversar sobre o meu caso" },
  },

  // Parcelas e custos
  {
    id: "consorcio-tem-juros",
    categoria: "custos",
    pergunta: "Consórcio tem juros?",
    resposta:
      "Não há juros sobre o crédito, porque ninguém empresta dinheiro ao grupo. Há, porém, outros custos: a taxa de administração, o fundo de reserva quando previsto, eventuais seguros e a atualização do valor do bem.",
    detalhe: [
      {
        tipo: "paragrafo",
        texto:
          "A prestação é a soma da parte que vai para o fundo comum, da taxa de administração e das demais obrigações previstas no contrato. Em caso de atraso, o contrato pode prever multa e juros de mora.",
      },
      {
        tipo: "paragrafo",
        texto:
          "Para comparar propostas, olhe o custo total ao longo do prazo e o índice de reajuste, não só o valor da primeira parcela.",
      },
    ],
    termos: ["sem juros", "custo", "mais barato", "quanto custa"],
    acao: { href: RADAR, rotulo: "Comparar taxas no Radar de grupos" },
    fonte: lei("arts. 27 e 28"),
  },
  {
    id: "taxa-de-administracao",
    categoria: "custos",
    pergunta: "O que é taxa de administração?",
    resposta:
      "É a remuneração da administradora pela formação e gestão do grupo, definida como um percentual do crédito e diluída nas parcelas ao longo do prazo. A lei não fixa um teto: cada grupo tem a sua.",
    detalhe: [
      {
        tipo: "tabela",
        legenda: "Exemplo hipotético",
        linhas: [
          ["Carta de crédito", "R$ 300.000"],
          ["Taxa de administração total (18%)", "R$ 54.000"],
        ],
      },
      {
        tipo: "paragrafo",
        texto:
          "Nesse exemplo, os R$ 54.000 são pagos aos poucos, dentro das parcelas. Por isso, taxa e prazo precisam ser comparados juntos. Alguns contratos cobram parte da taxa no início, como antecipação: ela deve aparecer destacada e é descontada do total.",
      },
    ],
    termos: ["taxa adm", "custo da administradora", "percentual"],
    acao: { href: RADAR, rotulo: "Ver taxas no Radar de grupos" },
    fonte: lei("arts. 5º, § 3º, e 27, § 3º"),
  },
  {
    id: "fundo-de-reserva",
    categoria: "custos",
    pergunta: "O que é fundo de reserva?",
    resposta:
      "É uma contribuição prevista em alguns contratos que forma uma reserva para proteger o grupo, por exemplo contra a inadimplência de participantes. Quando o contrato prevê, ela é obrigatória para todos e só pode ser usada nas finalidades previstas.",
    detalhe: [
      {
        tipo: "paragrafo",
        texto:
          "O percentual vem somado à parcela. Se sobrar saldo no encerramento do grupo, ele é devolvido aos participantes, conforme as regras do contrato.",
      },
    ],
    termos: ["reserva", "inadimplencia"],
    fonte: lei("art. 27, § 2º"),
  },
  {
    id: "parcela-reduzida",
    categoria: "custos",
    pergunta: "Como funciona a parcela reduzida?",
    resposta:
      "Alguns grupos permitem pagar uma parcela menor até a contemplação. A diferença não desaparece: depois da contemplação, ela é redistribuída nas parcelas restantes, que ficam maiores.",
    detalhe: [
      {
        tipo: "paragrafo",
        texto:
          "A parcela reduzida ajuda quem quer um crédito maior com o orçamento de hoje. Antes de escolher, simule a parcela depois da contemplação e confirme que ela cabe no orçamento, porque é esse valor que vai durar até o fim do prazo.",
      },
    ],
    termos: ["parcela pela metade", "meia parcela", "parcela menor", "plano reduzido"],
    acao: { href: SIMULADOR, rotulo: "Ver a parcela depois da contemplação" },
  },
  {
    id: "reajuste-da-parcela",
    categoria: "custos",
    pergunta: "A parcela pode aumentar? Como funcionam os reajustes?",
    resposta:
      "Sim: como a parcela é um percentual do valor do bem, ela acompanha a atualização desse valor, pelo índice e na periodicidade previstos no contrato. O crédito a receber é atualizado da mesma forma.",
    detalhe: [
      {
        tipo: "paragrafo",
        texto:
          "Em consórcios de imóveis é comum o uso do INCC, que acompanha o custo da construção, ou do IPCA, que mede a inflação ao consumidor. Em veículos, a atualização costuma seguir o preço do bem de referência. Ao comparar grupos, verifique qual índice cada um usa.",
      },
    ],
    termos: ["reajuste", "aumento", "incc", "ipca", "correcao", "atualizacao"],
    fonte: lei("arts. 24 e 27, § 1º"),
  },
  {
    id: "desistir-do-consorcio",
    categoria: "custos",
    pergunta: "E se eu desistir do consórcio?",
    resposta:
      "Quem pede para sair, ou é excluído por deixar de pagar conforme as regras do contrato, tem direito à devolução do que pagou ao fundo comum, mas não de imediato. A devolução acontece quando a cota excluída é sorteada nas assembleias ou, no máximo, no encerramento do grupo.",
    detalhe: [
      {
        tipo: "paragrafo",
        texto:
          "O valor devolvido corresponde ao percentual do bem que você já havia pago, aplicado ao preço do bem na data da contemplação da cota. A taxa de administração não volta, e o contrato pode prever multa por quebra contratual.",
      },
      {
        tipo: "paragrafo",
        texto:
          "Uma saída muitas vezes mais rápida é transferir a cota para outra pessoa, com a concordância da administradora.",
      },
    ],
    termos: ["desistir", "cancelar", "sair do consorcio", "devolucao", "reembolso", "excluido"],
    acao: { contato: "desistir-do-consorcio", rotulo: "Avaliar a minha cota" },
    fonte: lei("arts. 22 e 30"),
  },

  // Lances e contemplação
  {
    id: "contemplacao",
    categoria: "lances",
    pergunta: "O que significa ser contemplado?",
    resposta:
      "Ser contemplado é receber o direito de usar a carta de crédito para comprar o bem. Isso acontece por sorteio ou por lance, nas assembleias, desde que o grupo tenha recursos suficientes.",
    detalhe: [
      {
        tipo: "paragrafo",
        texto:
          "Depois da contemplação, a administradora analisa o bem escolhido, as garantias e a documentação antes de pagar o vendedor. As parcelas continuam até o fim do prazo.",
      },
    ],
    termos: ["contemplado", "ser sorteado", "receber a carta", "pegar o credito"],
    fonte: lei("arts. 22 e 23"),
  },
  {
    id: "sorteio",
    categoria: "lances",
    pergunta: "Como funciona o sorteio?",
    resposta:
      "Em cada assembleia, uma ou mais cotas são sorteadas entre os participantes em dia, conforme as regras do contrato. Muitas administradoras usam como referência os resultados da Loteria Federal.",
    detalhe: [
      {
        tipo: "paragrafo",
        texto:
          "Todos os participantes em dia concorrem, sem custo adicional. Quem está com parcela atrasada e ainda não foi contemplado não concorre até regularizar a situação. O número de sorteados por assembleia depende das regras e dos recursos do grupo.",
      },
    ],
    termos: ["sorteado", "loteria", "sorte"],
    fonte: lei("arts. 21 e 22"),
  },
  {
    id: "lance",
    categoria: "lances",
    pergunta: "O que é lance e qual a diferença entre lance livre e lance fixo?",
    resposta:
      "Lance é uma oferta de antecipar parte do valor da cota para ser contemplado antes. No lance livre, vence quem oferece o maior percentual; no lance fixo, o percentual é definido no contrato do grupo, e o desempate entre os interessados segue o contrato.",
    detalhe: [
      {
        tipo: "paragrafo",
        texto:
          "O valor do lance abate o saldo devedor. Se o lance não vencer, nada é cobrado. Ele pode ser pago com recursos próprios, com parte da própria carta (lance embutido) ou, em consórcios de imóveis, com o FGTS, nas condições das regras do fundo.",
      },
    ],
    termos: [
      "ofertar",
      "antecipar",
      "lance livre",
      "lance fixo",
      "maior lance",
      "dar dinheiro para contemplar",
    ],
    acao: { href: SIMULADOR, rotulo: "Simular um lance" },
    fonte: lei("art. 22, § 1º"),
  },
  {
    id: "lance-embutido",
    categoria: "lances",
    pergunta: "O que é lance embutido?",
    resposta:
      "Lance embutido é usar parte da própria carta de crédito para dar o lance, quando o grupo permite. O valor ofertado sai do crédito: se o lance vencer, você recebe uma carta menor.",
    detalhe: [
      {
        tipo: "tabela",
        legenda: "Exemplo hipotético, em um grupo que permite embutir até 25%",
        linhas: [
          ["Carta de crédito", "R$ 500.000"],
          ["Lance embutido (25%)", "R$ 125.000"],
          ["Crédito disponível após a contemplação", "R$ 375.000"],
        ],
      },
      {
        tipo: "paragrafo",
        texto:
          "Antes de usar o lance embutido, calcule o valor de que você realmente precisa para a compra. Uma estratégia comum é contratar uma carta maior já pensando no embutido.",
      },
    ],
    termos: ["usar a propria carta", "lance com o credito", "embutir", "lance com a carta"],
    acao: { href: SIMULADOR, rotulo: "Calcular um lance embutido" },
  },
  {
    id: "lance-proprio-e-embutido",
    categoria: "lances",
    pergunta: "Posso combinar lance próprio e lance embutido?",
    resposta:
      "Sim, quando o regulamento do grupo permite. A parte própria sai do seu bolso, a parte embutida sai da carta, e as duas somam o percentual ofertado.",
    detalhe: [
      {
        tipo: "tabela",
        legenda: "Exemplo hipotético: lance de 40% em uma carta de R$ 400.000",
        linhas: [
          ["Lance total (40%)", "R$ 160.000"],
          ["Parte embutida (25%)", "R$ 100.000"],
          ["Parte própria (15%)", "R$ 60.000"],
          ["Crédito disponível após a contemplação", "R$ 300.000"],
        ],
      },
    ],
    termos: ["lance misto", "combinar", "lance composto"],
    acao: { href: SIMULADOR, rotulo: "Simular lance próprio e embutido" },
  },
  {
    id: "garantir-contemplacao",
    categoria: "lances",
    pergunta: "Dá para garantir a contemplação?",
    resposta:
      "Não: em uma cota ainda não contemplada, sorteio e lance dependem das regras e dos recursos de cada assembleia, e ninguém pode prometer uma data. Quem precisa do crédito com certeza pode avaliar a compra de uma carta já contemplada.",
    detalhe: [
      {
        tipo: "paragrafo",
        texto:
          "Desconfie de quem promete data certa de contemplação: é prática irregular e um sinal comum de golpe. Dados históricos ajudam a escolher grupos com mais contemplações por mês, mas não preveem o resultado de uma assembleia.",
      },
    ],
    termos: ["contemplacao garantida", "certeza", "promessa", "golpe", "data certa"],
    acao: { href: RADAR, rotulo: "Ver contemplações por mês no Radar" },
  },
  {
    id: "depois-do-lance",
    categoria: "lances",
    pergunta: "Depois do lance, o que muda: a parcela ou o prazo?",
    resposta:
      "Depende do contrato e, em muitos grupos, da sua escolha: o valor do lance pode reduzir o número de parcelas restantes ou o valor de cada uma. Nos dois casos, ele abate o saldo devedor.",
    detalhe: [
      {
        tipo: "paragrafo",
        texto:
          "Reduzir o prazo encerra os pagamentos mais cedo e diminui a exposição aos reajustes futuros. Reduzir a parcela alivia o orçamento mensal, o que pode ser útil quando o bem vai gerar renda, como um imóvel para aluguel.",
      },
    ],
    termos: ["abater", "saldo devedor", "diminuir parcela", "diminuir prazo", "amortizar"],
    acao: { href: SIMULADOR, rotulo: "Simular os dois cenários" },
  },

  // Cartas contempladas
  {
    id: "carta-contemplada",
    categoria: "cartas",
    pergunta: "O que é carta contemplada?",
    resposta:
      "É uma cota de consórcio que já foi contemplada e cujo crédito ainda não foi usado. O titular pode transferi-la a outra pessoa, que assume as parcelas restantes e passa a ter o crédito disponível.",
    detalhe: [
      {
        tipo: "paragrafo",
        texto:
          "Para quem compra, a vantagem é ter o crédito sem esperar sorteio ou lance. Em troca, paga ao titular um valor combinado entre as partes, que reembolsa o que ele já pagou e, em geral, inclui um ágio.",
      },
    ],
    termos: ["consorcio pronto", "carta pronta", "credito imediato", "carta ja contemplada"],
    acao: { contato: "carta-contemplada", rotulo: "Falar sobre cartas contempladas" },
    aprofundar: ESTOQUE_DE_CARTAS,
    fonte: lei("art. 13"),
  },
  {
    id: "comprar-carta-contemplada",
    categoria: "cartas",
    pergunta: "Como funciona a compra de uma carta contemplada?",
    resposta:
      "O comprador paga ao titular o valor combinado e a cota é transferida para o nome dele, com a concordância da administradora, que analisa o novo titular. Depois, ele assume as parcelas restantes e usa o crédito para comprar o bem.",
    detalhe: [
      { tipo: "paragrafo", texto: "Os passos usuais são:" },
      {
        tipo: "lista",
        itens: [
          "escolher uma carta com crédito, saldo devedor e parcelas compatíveis com o objetivo",
          "confirmar com a administradora a situação da cota",
          "assinar o contrato de cessão e pagar ao titular nas condições combinadas, de preferência vinculadas à aprovação da transferência",
          "aguardar a aprovação da transferência e a análise de crédito do novo titular",
          "usar o crédito na compra do bem, depois da análise do bem pela administradora",
        ],
      },
    ],
    termos: ["comprar carta", "transferencia", "cessao", "como comprar"],
    acao: { contato: "comprar-carta-contemplada", rotulo: "Falar sobre cartas contempladas" },
    aprofundar: ESTOQUE_DE_CARTAS,
    fonte: lei("art. 13"),
  },
  {
    id: "carta-contemplada-e-segura",
    categoria: "cartas",
    pergunta: "Comprar carta contemplada é seguro? Como verificar?",
    resposta:
      "Pode ser, desde que a transferência seja feita pela administradora e a cota seja verificada antes de qualquer pagamento. Os golpes mais comuns envolvem cartas que não existem ou que não estão contempladas.",
    detalhe: [
      { tipo: "paragrafo", texto: "Antes de pagar:" },
      {
        tipo: "lista",
        itens: [
          "confirme diretamente com a administradora, pelos canais oficiais dela, que a cota existe, está contemplada e pertence ao vendedor",
          "verifique se a administradora é autorizada pelo Banco Central",
          "desconfie de pagamento a quem não é o titular da cota, de pressa e de condições muito abaixo das demais",
          "formalize tudo em contrato de cessão, com a concordância da administradora",
        ],
      },
      {
        tipo: "paragrafo",
        texto: "Uma assessoria especializada pode conduzir essas verificações por você.",
      },
    ],
    termos: ["golpe", "fraude", "verificar carta", "confiavel", "seguranca"],
    acao: { contato: "carta-contemplada-e-segura", rotulo: "Falar sobre cartas contempladas" },
    fonte: BCB_INSTITUICOES,
  },
  {
    id: "agio",
    categoria: "cartas",
    pergunta: "O que é ágio na carta contemplada?",
    resposta:
      "Ágio é o valor que o comprador paga ao titular, além do que ele já pagou na cota, pela vantagem de ter o crédito disponível imediatamente. O valor é negociado entre as partes.",
    detalhe: [
      {
        tipo: "paragrafo",
        texto:
          "Para avaliar se o ágio compensa, some tudo o que você vai desembolsar (o valor pago ao titular mais as parcelas restantes) e compare com o crédito que vai receber e com o custo de outras alternativas, como o financiamento.",
      },
    ],
    termos: ["entrada", "quanto custa uma carta", "preco da carta", "valor da carta"],
    acao: { contato: "agio", rotulo: "Falar sobre cartas contempladas" },
  },
  {
    id: "vender-cota",
    categoria: "cartas",
    pergunta: "Posso vender minha cota ou carta?",
    resposta:
      "Sim. A lei permite transferir os direitos e as obrigações da cota a outra pessoa, contemplada ou não, desde que a administradora concorde previamente.",
    detalhe: [
      {
        tipo: "paragrafo",
        texto:
          "Cotas contempladas com crédito ainda não usado costumam ter mais procura. A venda também é uma alternativa à desistência, que só devolve os valores quando a cota excluída é sorteada ou no encerramento do grupo.",
      },
    ],
    termos: ["vender", "repassar", "transferir", "passar a cota", "vender carta"],
    acao: { contato: "vender-cota", rotulo: "Avaliar a venda da minha cota" },
    fonte: lei("art. 13"),
  },

  // Consórcio para construir patrimônio
  {
    id: "construir-patrimonio",
    categoria: "patrimonio",
    pergunta: "É possível construir patrimônio com consórcio?",
    resposta:
      "Sim, com planejamento: o consórcio permite adquirir imóveis e outros bens sem juros e pode ser combinado com lances, cartas contempladas e a renda dos próprios bens para ampliar o patrimônio ao longo do tempo.",
    detalhe: [
      {
        tipo: "paragrafo",
        texto:
          "O ponto de partida é o orçamento: quanto você pode destinar por mês sem comprometer a reserva de emergência, e por quanto tempo. A partir daí, definem-se o tipo de bem, o valor do crédito, o uso de lance e o que fazer depois da contemplação.",
      },
      {
        tipo: "paragrafo",
        texto: "Aluguel e valorização não são garantidos, e o plano deve funcionar mesmo sem eles.",
      },
    ],
    termos: ["investir", "investimento", "renda passiva", "alavancagem", "enriquecer"],
    acao: { contato: "construir-patrimonio", rotulo: "Montar uma estratégia com um especialista" },
    aprofundar: GUIA_IMOVEIS,
  },
  {
    id: "aluguel-paga-parcela",
    categoria: "patrimonio",
    pergunta: "O aluguel pode pagar a parcela do consórcio?",
    resposta:
      "Pode ajudar a pagar parte da parcela, e em alguns casos a parcela inteira, depois que o imóvel é comprado com o crédito e alugado. Mas o plano precisa funcionar também nos meses sem inquilino.",
    detalhe: [
      {
        tipo: "tabela",
        legenda: "Exemplo hipotético, por mês",
        linhas: [
          ["Aluguel recebido", "R$ 2.500"],
          ["Despesas e provisões (vacância, manutenção, impostos)", "R$ 500"],
          ["Receita líquida", "R$ 2.000"],
          ["Parcela do consórcio", "R$ 3.000"],
          ["Complemento do seu orçamento", "R$ 1.000"],
        ],
      },
      {
        tipo: "paragrafo",
        texto:
          "Até a contemplação, as parcelas saem do seu orçamento, sem aluguel. E aluguel e valorização não são garantidos: o planejamento deve considerar a sua capacidade de pagar sem essa receita.",
      },
    ],
    termos: ["viver de aluguel", "renda de aluguel", "imovel para alugar", "short stay", "airbnb"],
    acao: { contato: "aluguel-paga-parcela", rotulo: "Montar uma estratégia com um especialista" },
    aprofundar: GUIA_IMOVEIS,
  },
  {
    id: "a-vista-ou-consorcio",
    categoria: "patrimonio",
    pergunta: "Comprar imóvel à vista ou com consórcio?",
    resposta:
      "Quem tem o valor total pode comprar à vista e ter o imóvel de imediato, sem os custos do consórcio. O consórcio pode fazer sentido para preservar parte do dinheiro aplicado, usar parte dele como lance ou adquirir mais de um imóvel com o mesmo recurso.",
    detalhe: [
      {
        tipo: "paragrafo",
        texto:
          "A comparação depende de números concretos: o rendimento do dinheiro aplicado, o custo total do consórcio (taxa de administração e reajustes) e quanto tempo você aceita esperar pela contemplação.",
      },
    ],
    termos: [
      "a vista",
      "dinheiro guardado",
      "tenho o dinheiro",
      "aplicar ou comprar",
      "imobiliario",
    ],
    acao: { contato: "a-vista-ou-consorcio", rotulo: "Fazer a conta com um especialista" },
    aprofundar: GUIA_IMOVEIS,
  },
  {
    id: "mais-de-um-imovel",
    categoria: "patrimonio",
    pergunta: "Como adquirir mais de um imóvel com consórcio?",
    resposta:
      "Contratando mais de uma cota, ao mesmo tempo ou em sequência, dentro do que o orçamento suporta. Os lances e a renda dos primeiros imóveis podem ajudar a viabilizar os seguintes.",
    detalhe: [
      {
        tipo: "paragrafo",
        texto:
          "Cada cota é analisada separadamente na contemplação, e o Banco Central limita o percentual de cotas de um mesmo participante em um grupo. Por isso, é comum distribuir as cotas entre grupos e administradoras diferentes. Também é possível juntar duas ou mais cartas para comprar um único imóvel de valor maior, quando as administradoras aceitam.",
      },
    ],
    termos: [
      "varios imoveis",
      "imobiliario",
      "mais de uma cota",
      "duas cartas",
      "juntar cartas",
      "multiplas cotas",
    ],
    acao: { contato: "mais-de-um-imovel", rotulo: "Montar uma estratégia com um especialista" },
    aprofundar: GUIA_IMOVEIS,
    fonte: lei("art. 15"),
  },
  {
    id: "quanto-por-mes",
    categoria: "patrimonio",
    pergunta: "Tenho R$ 2 mil por mês. Que patrimônio posso planejar?",
    resposta:
      "Depende do tipo de bem, do prazo e da taxa do grupo: o mesmo valor mensal corresponde a créditos diferentes em grupos diferentes. O Radar de grupos mostra a parcela estimada para cada valor de crédito e ajuda a achar o que cabe no seu orçamento.",
    detalhe: [
      {
        tipo: "paragrafo",
        texto:
          "Considere também a parcela depois da contemplação, se escolher parcela reduzida, e os reajustes previstos no contrato. Uma margem no orçamento evita que um imprevisto comprometa o plano.",
      },
    ],
    termos: ["por mes", "mensal", "orcamento", "quanto pagar", "salario"],
    acao: { href: RADAR, rotulo: "Ver parcelas no Radar de grupos" },
    aprofundar: GUIA_IMOVEIS,
  },
  {
    id: "riscos",
    categoria: "patrimonio",
    pergunta: "Quais são os riscos de usar consórcio para investir?",
    resposta:
      "Os principais são não ser contemplado no momento esperado, as parcelas subirem com os reajustes e a renda ou a valorização do bem ficarem abaixo do planejado. Esses riscos crescem quando o plano depende de várias cotas ao mesmo tempo.",
    detalhe: [
      { tipo: "paragrafo", texto: "Para reduzir os riscos:" },
      {
        tipo: "lista",
        itens: [
          "mantenha uma reserva de emergência separada das parcelas",
          "faça o plano funcionar sem contar com contemplação rápida",
          "considere meses sem inquilino e as despesas do imóvel",
          "use no lance recursos que não farão falta no curto prazo",
          "contrate só com administradoras autorizadas pelo Banco Central e com informações claras",
        ],
      },
    ],
    termos: ["risco", "perigo", "prejuizo", "cuidados", "alavancagem"],
    acao: { contato: "riscos", rotulo: "Avaliar o meu plano com um especialista" },
    aprofundar: GUIA_IMOVEIS,
  },
];

/** As perguntas aprovadas da Quem Somos, mesma fonte, para não divergirem. */
const SOBRE_A_ADAMAS: readonly Duvida[] = PERGUNTAS.map((p) => ({
  id: p.id,
  categoria: "adamas",
  pergunta: p.pergunta,
  resposta: p.resposta,
  ...(p.link ? { acao: p.link } : {}),
}));

export const DUVIDAS: readonly Duvida[] = [...PROPRIAS, ...SOBRE_A_ADAMAS];

/** Sem as da Quem Somos, que já têm FAQPage lá. */
export const DUVIDAS_PROPRIAS: readonly Duvida[] = PROPRIAS;

/**
 * Bloco da home: o essencial para quem chega, ligado ao que a home oferece (simulador,
 * cartas contempladas, patrimônio). Sem FAQPage lá: a marcação fica só na página de
 * perguntas frequentes, para o Google não ver as mesmas perguntas em dois lugares.
 */
const IDS_DA_HOME = [
  "o-que-e-consorcio",
  "consorcio-ou-financiamento",
  "consorcio-tem-juros",
  "lance",
  "carta-contemplada",
  "construir-patrimonio",
] as const;

export const DUVIDAS_DA_HOME: readonly Duvida[] = IDS_DA_HOME.map((id) => {
  const duvida = PROPRIAS.find((d) => d.id === id);
  if (!duvida) throw new Error(`Pergunta da home inexistente: ${id}`);
  return duvida;
});

function textoDoBloco(bloco: Bloco): string {
  switch (bloco.tipo) {
    case "paragrafo":
      return bloco.texto;
    case "lista":
      return `${bloco.itens.join("; ")}.`;
    case "tabela":
      return `${bloco.legenda}: ${bloco.linhas.map(([a, b]) => `${a} ${b}`).join("; ")}.`;
  }
}

/** Resposta e detalhe em texto corrido: o `acceptedAnswer` do FAQPage e o corpo da busca. */
export function textoDaDuvida(d: Duvida): string {
  return [d.resposta, ...(d.detalhe ?? []).map(textoDoBloco)].join(" ");
}

export function itemBuscavel(d: Duvida): ItemBuscavel {
  return { id: d.id, pergunta: d.pergunta, termos: d.termos ?? [], corpo: textoDaDuvida(d) };
}

const CAMINHO = "/perguntas-frequentes";

/** FAQPage da /perguntas-frequentes: só as perguntas próprias (as da Quem Somos já são marcadas lá). */
export function faqJsonLd() {
  return {
    "@type": "FAQPage",
    "@id": `${absoluteUrl(CAMINHO)}#perguntas`,
    isPartOf: { "@id": IDS.pagina(CAMINHO) },
    inLanguage: "pt-BR",
    mainEntity: DUVIDAS_PROPRIAS.map((d) => ({
      "@type": "Question",
      name: d.pergunta,
      url: absoluteUrl(`${CAMINHO}#${d.id}`),
      acceptedAnswer: { "@type": "Answer", text: textoDaDuvida(d) },
    })),
  };
}
