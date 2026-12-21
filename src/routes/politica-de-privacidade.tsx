import type { ReactNode } from "react";
import { createFileRoute } from "@tanstack/react-router";

import { SITE_URL, absoluteUrl } from "@/lib/seo";

const TITULO = "Política de Privacidade | Adamas Capital";
const DESCRICAO =
  "Como a Adamas Capital trata os dados pessoais de quem usa o site: o que é coletado, para quê, com quem é compartilhado, por quanto tempo fica guardado e como exercer os seus direitos.";

const ATUALIZACAO = "21 de dezembro de 2026";
const EMAIL = "privacidade@adamascapital.com.br";

export const Route = createFileRoute("/politica-de-privacidade")({
  head: () => ({
    meta: [
      { title: TITULO },
      { name: "description", content: DESCRICAO },
      { property: "og:title", content: TITULO },
      { property: "og:description", content: DESCRICAO },
      { name: "twitter:title", content: TITULO },
      { name: "twitter:description", content: DESCRICAO },
    ],
    links: SITE_URL ? [{ rel: "canonical", href: absoluteUrl("/politica-de-privacidade") }] : [],
  }),
  component: PaginaPrivacidade,
});

const SECOES = [
  { id: "quem-somos", titulo: "Quem é o responsável pelos seus dados" },
  { id: "dados-coletados", titulo: "Quais dados coletamos" },
  { id: "finalidades", titulo: "Para que usamos e com qual base legal" },
  { id: "compartilhamento", titulo: "Com quem compartilhamos" },
  { id: "transferencia-internacional", titulo: "Transferência internacional" },
  { id: "navegador", titulo: "Cookies e armazenamento no navegador" },
  { id: "retencao", titulo: "Por quanto tempo guardamos" },
  { id: "seguranca", titulo: "Como protegemos os dados" },
  { id: "direitos", titulo: "Seus direitos e como exercê-los" },
  { id: "menores", titulo: "Menores de idade" },
  { id: "terceiros", titulo: "Serviços e sites de terceiros" },
  { id: "alteracoes", titulo: "Alterações desta política" },
  { id: "contato", titulo: "Fale com a gente" },
] as const;

type IdSecao = (typeof SECOES)[number]["id"];

const RESUMO = [
  "Pedimos só o necessário para responder ao seu pedido: nome e telefone ou WhatsApp, e o que você procura.",
  "Usamos os dados para atender você e montar a proposta. Não vendemos dados pessoais.",
  "Cookies de estatística e de publicidade só são usados se você permitir, e você pode mudar de ideia quando quiser.",
  "Você pode pedir acesso, correção ou exclusão dos seus dados a qualquer momento, sem custo.",
];

const FINALIDADES = [
  {
    finalidade: "Responder ao seu contato ou à sua simulação e preparar uma proposta",
    dados: "Nome, telefone ou WhatsApp, e-mail, interesse, mensagem e dados da simulação",
    base: "Procedimentos preliminares a um contrato, a seu pedido (art. 7º, V)",
  },
  {
    finalidade:
      "Apresentar a sua solicitação às administradoras de consórcio e instituições parceiras, quando você decide seguir com uma proposta",
    dados: "Dados de contato e da operação pretendida",
    base: "Procedimentos preliminares e execução de contrato (art. 7º, V)",
  },
  {
    finalidade: "Saber de qual campanha ou anúncio a visita veio, para avaliar nossos canais",
    dados: "Parâmetros de campanha e identificadores de clique de anúncios",
    base: "Legítimo interesse (art. 7º, IX)",
  },
  {
    finalidade:
      "Medir as visitas ao site e o resultado das nossas campanhas, com ferramentas do Google e de plataformas de anúncio",
    dados:
      "Páginas visitadas, dados técnicos do navegador e do aparelho, identificadores de cookies e eventos como o envio de um formulário, sem nome, telefone ou e-mail",
    base: "Consentimento (art. 7º, I), dado no aviso de cookies e revogável a qualquer momento",
  },
  {
    finalidade: "Manter o site seguro, evitar envios automáticos e abusos",
    dados: "Endereço IP e dados técnicos da requisição",
    base: "Legítimo interesse (art. 7º, IX)",
  },
  {
    finalidade: "Enviar novidades e oportunidades que vão além do seu pedido",
    dados: "Nome e canal de contato",
    base: "Consentimento (art. 7º, I), que pode ser revogado a qualquer momento",
  },
  {
    finalidade: "Cumprir obrigações legais e regulatórias e nos defender em processos",
    dados: "Os dados necessários em cada caso",
    base: "Obrigação legal e exercício regular de direitos (art. 7º, II e VI)",
  },
];

const DIREITOS = [
  "confirmar se tratamos dados seus e ter acesso a eles;",
  "corrigir dados incompletos, inexatos ou desatualizados;",
  "pedir a anonimização, o bloqueio ou a eliminação de dados desnecessários, excessivos ou tratados em desacordo com a lei;",
  "pedir a portabilidade dos dados a outro fornecedor;",
  "pedir a eliminação dos dados tratados com base no seu consentimento;",
  "saber com quais entidades compartilhamos os seus dados;",
  "saber que pode deixar de dar o consentimento e o que acontece nesse caso;",
  "revogar o consentimento a qualquer momento;",
  "opor-se a um tratamento feito com base em legítimo interesse, quando discordar dele;",
  "pedir a revisão de decisões tomadas apenas por tratamento automatizado que afetem os seus interesses.",
];

function PaginaPrivacidade() {
  return (
    <section className="container-site py-12 md:py-16">
      <header className="max-w-[46rem]">
        <h1 className="titulo text-[2.375rem] text-balance sm:text-5xl lg:text-[3.4rem]">
          Política de Privacidade
        </h1>
        <p className="mt-5 text-lg text-muted">
          Esta política explica como a Adamas Capital trata os dados pessoais de quem visita o site,
          faz uma simulação ou pede contato, de acordo com a Lei Geral de Proteção de Dados Pessoais
          (Lei nº 13.709/2018, a LGPD).
        </p>
        <p className="mt-4 text-[0.875rem] text-muted">Última atualização: {ATUALIZACAO}</p>
      </header>

      <div className="mt-10 max-w-[46rem] rounded-2xl border border-line bg-white p-6 md:p-8">
        <h2 className="text-xl leading-snug font-semibold">Em resumo</h2>
        <ul className="mt-4 grid gap-3">
          {RESUMO.map((item) => (
            <li key={item} className="flex gap-3 text-[1.0625rem] leading-relaxed">
              <span
                aria-hidden="true"
                className="mt-[0.7em] size-1.5 shrink-0 rounded-full bg-gold-700"
              />
              {item}
            </li>
          ))}
        </ul>
        <p className="mt-5 text-[0.9375rem] text-muted">
          O resumo ajuda a leitura, mas não substitui o texto completo abaixo.
        </p>
      </div>

      <div className="mt-14 grid gap-12 lg:grid-cols-[15rem_minmax(0,46rem)] lg:gap-16">
        <nav aria-label="Seções da política" className="lg:sticky lg:top-8 lg:self-start">
          <p className="text-[0.8125rem] font-semibold text-muted">Nesta página</p>
          <ol className="mt-3 grid gap-2 text-[0.9375rem]">
            {SECOES.map((secao, i) => (
              <li key={secao.id} className="flex gap-2.5">
                <span className="w-5 shrink-0 text-right text-muted tabular-nums">{i + 1}.</span>
                <a
                  href={`#${secao.id}`}
                  className="underline-offset-4 decoration-gold-700 decoration-[1.5px] hover:underline"
                >
                  {secao.titulo}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="grid gap-12">
          <Secao id="quem-somos">
            <p>
              O controlador dos dados pessoais tratados neste site é a{" "}
              <strong className="font-semibold">ADAMAS INTERMEDIAÇÕES LTDA.</strong>, que atua com a
              marca Adamas Capital, inscrita no CNPJ sob o nº 55.716.712/0001-01, com sede na Rua
              Pedro Carlos de Souza, 84, sala 209, Ilha de Santa Maria, Vitória (ES).
            </p>
            <p>
              É a Adamas Capital que decide como e para que os seus dados são usados. Quando outras
              empresas tratam dados em nosso nome, como os fornecedores de tecnologia descritos na
              seção 4, elas seguem as nossas instruções.
            </p>
          </Secao>

          <Secao id="dados-coletados">
            <h3 className="font-semibold">Dados que você nos informa</h3>
            <ul className="lista">
              <li>
                <strong className="font-semibold">No formulário de contato:</strong> nome, telefone,
                e-mail (opcional), o que você procura e a mensagem que escrever.
              </li>
              <li>
                <strong className="font-semibold">Na simulação de consórcio:</strong> nome,
                WhatsApp, tipo de bem e valor do crédito pretendido. Se você marcar condições do
                Radar de grupos como de interesse, elas são registradas junto com o seu pedido.
              </li>
            </ul>
            <p>
              Os simuladores que não pedem contato, como o simulador de lance, fazem as contas no
              seu próprio navegador: os valores digitados não são enviados para nós.
            </p>

            <h3 className="mt-2 font-semibold">Dados coletados durante a navegação</h3>
            <ul className="lista">
              <li>
                <strong className="font-semibold">Dados técnicos:</strong> endereço IP, data e hora
                do acesso e informações do navegador, registrados pelo servidor a cada requisição.
              </li>
              <li>
                <strong className="font-semibold">Origem da visita:</strong> quando você chega por
                um link de campanha ou anúncio, guardamos os parâmetros de campanha (UTM) e os
                identificadores de clique do Google e da Meta que vêm no endereço, para saber de
                onde veio o contato.
              </li>
              <li>
                <strong className="font-semibold">Estatística e publicidade:</strong> somente se
                você permitir no aviso de cookies, as páginas que você visita e as ações no site
                (como enviar um formulário) são medidas por ferramentas do Google e de plataformas
                de anúncio. Veja a seção{" "}
                <a
                  href="#navegador"
                  className="font-medium underline decoration-gold-700 decoration-[1.5px] underline-offset-4"
                >
                  Cookies e armazenamento no navegador
                </a>
                .
              </li>
            </ul>

            <h3 className="mt-2 font-semibold">O que o site não pede</h3>
            <p>
              O site não pede CPF, documentos, renda nem dados pessoais sensíveis (como saúde,
              religião ou origem racial). Se você seguir com uma proposta, alguns desses dados podem
              ser pedidos depois, no atendimento, apenas quando forem necessários para a operação, e
              o tratamento deles também segue esta política.
            </p>
          </Secao>

          <Secao id="finalidades">
            <p>
              Cada uso dos seus dados tem uma finalidade definida e uma base legal prevista no
              artigo 7º da LGPD. Não usamos os dados para finalidades diferentes das informadas
              aqui.
            </p>
            <div>
              <div
                aria-hidden="true"
                className="hidden grid-cols-[1.3fr_1fr_1fr] gap-6 border-b border-navy pb-3 text-[0.8125rem] font-semibold md:grid"
              >
                <span>Finalidade</span>
                <span>Dados usados</span>
                <span>Base legal</span>
              </div>
              <ul>
                {FINALIDADES.map((linha) => (
                  <li
                    key={linha.finalidade}
                    className="grid gap-2 border-b border-line py-5 md:grid-cols-[1.3fr_1fr_1fr] md:gap-6"
                  >
                    <p className="font-medium">{linha.finalidade}</p>
                    <Rotulado rotulo="Dados usados">{linha.dados}</Rotulado>
                    <Rotulado rotulo="Base legal">{linha.base}</Rotulado>
                  </li>
                ))}
              </ul>
            </div>
            <p>
              Hoje o site não envia comunicações de marketing. Se passarmos a enviar, só o faremos
              com o seu consentimento, e cada mensagem trará uma forma simples de parar de
              recebê-las.
            </p>
          </Secao>

          <Secao id="compartilhamento">
            <p>
              A Adamas Capital não vende, aluga nem cede dados pessoais. Compartilhamos dados apenas
              quando é preciso para atender você, e somente o necessário em cada caso:
            </p>
            <ul className="lista">
              <li>
                <strong className="font-semibold">Fornecedores de tecnologia</strong> que trabalham
                em nosso nome: hospedagem do site, sistema de gestão de clientes (CRM) e plataforma
                de atendimento por WhatsApp. Eles só podem usar os dados para prestar o serviço
                contratado.
              </li>
              <li>
                <strong className="font-semibold">Google e plataformas de anúncio</strong> (como a
                Meta), somente se você permitir os cookies de estatística ou de publicidade. Eles
                recebem dados de navegação e de uso do site, nunca o seu nome, telefone ou e-mail, e
                tratam esses dados também de acordo com as políticas de privacidade deles.
              </li>
              <li>
                <strong className="font-semibold">
                  Administradoras de consórcio e instituições parceiras
                </strong>
                , quando você decide seguir com uma proposta. A partir daí, cada instituição também
                trata os dados como controladora, de acordo com a política de privacidade dela.
              </li>
              <li>
                <strong className="font-semibold">Autoridades públicas</strong>, quando houver
                obrigação legal, ordem judicial ou pedido de autoridade competente, e para a defesa
                dos nossos direitos em processos.
              </li>
            </ul>
          </Secao>

          <Secao id="transferencia-internacional">
            <p>
              Alguns fornecedores de tecnologia podem armazenar ou processar dados em servidores
              fora do Brasil. Nesses casos, a transferência segue o que a LGPD permite (artigo 33),
              com fornecedores que oferecem garantias adequadas de proteção, como cláusulas
              contratuais e padrões de segurança reconhecidos.
            </p>
          </Secao>

          <Secao id="navegador">
            <p>
              Para funcionar, o site guarda três informações no armazenamento do seu próprio
              navegador:
            </p>
            <ul className="lista">
              <li>
                <strong className="font-semibold">Sua escolha sobre cookies</strong>, por até 12
                meses, para não perguntar de novo a cada visita.
              </li>
              <li>
                <strong className="font-semibold">Origem da visita</strong> (parâmetros de campanha
                e identificadores de clique), por até 90 dias. Assim, se você voltar depois e pedir
                contato, sabemos qual campanha trouxe você.
              </li>
              <li>
                <strong className="font-semibold">Referência da simulação e primeiro nome</strong>,
                apenas durante a sessão, para que o Radar de grupos não peça os seus dados de novo.
                Essa informação some quando você fecha a aba.
              </li>
            </ul>
            <p>
              O site carrega o Google Tag Manager, a ferramenta que organiza os códigos de medição.
              Ele não grava cookies por conta própria. Os cookies de terceiros só são gravados se
              você permitir no aviso que aparece na primeira visita:
            </p>
            <ul className="lista">
              <li>
                <strong className="font-semibold">Estatística:</strong> contam visitas e páginas
                vistas, para entendermos o que funciona no site (por exemplo, Google Analytics).
              </li>
              <li>
                <strong className="font-semibold">Publicidade:</strong> medem o resultado dos
                anúncios e permitem mostrar anúncios a quem já visitou o site (por exemplo, Google
                Ads e Meta).
              </li>
            </ul>
            <p>
              Enquanto você não permitir, essas ferramentas não gravam cookies no seu navegador.
              Recusar não muda nada no uso do site. Você pode mudar a sua escolha a qualquer momento
              pelo link &ldquo;Preferências de cookies&rdquo;, no rodapé de todas as páginas, ou
              apagar tudo limpando os dados do site nas configurações do navegador.
            </p>
          </Secao>

          <Secao id="retencao">
            <p>
              Guardamos os dados pessoais apenas pelo tempo necessário para cumprir as finalidades
              desta política:
            </p>
            <ul className="lista">
              <li>
                <strong className="font-semibold">No site:</strong> o pedido fica guardado só até
                ser entregue ao nosso sistema de atendimento. Depois disso, os dados pessoais são
                apagados do site, e um registro sem dados pessoais fica por 30 dias, para evitar
                pedidos duplicados.
              </li>
              <li>
                <strong className="font-semibold">No atendimento:</strong> enquanto durar a
                negociação. Se houver contratação, pelos prazos exigidos pela legislação (como os
                prazos fiscais e os de prescrição previstos no Código Civil e no Código de Defesa do
                Consumidor).
              </li>
              <li>
                <strong className="font-semibold">Dados técnicos de acesso:</strong> pelo prazo de
                seis meses previsto no Marco Civil da Internet (Lei nº 12.965/2014), quando
                aplicável.
              </li>
            </ul>
            <p>
              Terminado o prazo, os dados são eliminados ou anonimizados, de forma que não seja mais
              possível identificar você.
            </p>
          </Secao>

          <Secao id="seguranca">
            <p>
              Adotamos medidas técnicas e administrativas para proteger os dados contra acessos não
              autorizados, perda, alteração ou divulgação indevida, entre elas: conexão
              criptografada (HTTPS) em todo o site, chaves de acesso aos sistemas guardadas apenas
              no servidor, acesso aos dados restrito a quem participa do atendimento e eliminação
              dos dados do site assim que são entregues ao sistema de atendimento.
            </p>
            <p>
              Nenhum sistema é totalmente imune a falhas. Se ocorrer um incidente de segurança que
              possa causar risco ou dano relevante a você, comunicaremos você e a Autoridade
              Nacional de Proteção de Dados (ANPD), nos prazos e na forma previstos na
              regulamentação.
            </p>
          </Secao>

          <Secao id="direitos">
            <p>A LGPD garante a você, como titular dos dados, o direito de:</p>
            <ul className="lista">
              {DIREITOS.map((direito) => (
                <li key={direito}>{direito}</li>
              ))}
            </ul>
            <p>
              Para exercer qualquer um desses direitos, escreva para <LinkEmail />. O pedido é
              gratuito. Para proteger você, podemos pedir informações que confirmem a sua identidade
              antes de atender. Respondemos em até 15 dias.
            </p>
            <p>
              Alguns pedidos podem ter limites previstos em lei, como a guarda de dados exigida por
              obrigação legal. Nesses casos, explicaremos o motivo. Se não ficar satisfeito com a
              nossa resposta, você também pode apresentar uma reclamação à{" "}
              <a
                href="https://www.gov.br/anpd"
                target="_blank"
                rel="noopener noreferrer"
                className="link"
              >
                ANPD
              </a>
              .
            </p>
          </Secao>

          <Secao id="menores">
            <p>
              Os serviços da Adamas Capital são destinados a maiores de 18 anos. Não coletamos
              intencionalmente dados de crianças e adolescentes. Se você souber que um menor nos
              enviou dados, escreva para <LinkEmail /> e faremos a exclusão.
            </p>
          </Secao>

          <Secao id="terceiros">
            <p>
              O atendimento pode acontecer pelo WhatsApp, e o site tem links para outros serviços,
              como o portal da ANPD. Esses serviços têm políticas de privacidade próprias, que valem
              para o que acontece dentro deles. Recomendamos que você as conheça.
            </p>
          </Secao>

          <Secao id="alteracoes">
            <p>
              Esta política pode mudar para acompanhar a lei, os nossos serviços ou o próprio site.
              A data da última atualização fica sempre no topo da página. Se a mudança for
              relevante, como uma nova finalidade ou um novo tipo de compartilhamento, daremos
              destaque a ela no site e, quando for o caso, pediremos um novo consentimento.
            </p>
          </Secao>

          <Secao id="contato">
            <p>
              Dúvidas, pedidos e reclamações sobre privacidade e proteção de dados podem ser
              enviados para o nosso canal de atendimento ao titular, que responde também como canal
              do encarregado pelo tratamento de dados pessoais:
            </p>
            <address className="rounded-2xl border border-line bg-white p-6 not-italic">
              <p className="font-semibold">ADAMAS INTERMEDIAÇÕES LTDA.</p>
              <p className="mt-1 text-muted">CNPJ 55.716.712/0001-01</p>
              <p className="text-muted">
                Rua Pedro Carlos de Souza, 84, sala 209, Ilha de Santa Maria, Vitória (ES)
              </p>
              <p className="mt-3">
                E-mail: <LinkEmail />
              </p>
            </address>
          </Secao>
        </div>
      </div>
    </section>
  );
}

function Secao({ id, children }: { id: IdSecao; children: ReactNode }) {
  const indice = SECOES.findIndex((s) => s.id === id);
  const secao = SECOES[indice];
  return (
    <section id={id} aria-labelledby={`${id}-titulo`} className="scroll-mt-6">
      <h2
        id={`${id}-titulo`}
        className="flex items-baseline gap-3 border-t-[1.5px] border-navy pt-5 text-2xl leading-snug font-semibold"
      >
        <span className="text-[1.0625rem] text-gold-700 tabular-nums">{indice + 1}.</span>
        {secao.titulo}
      </h2>
      <div className="texto-legal mt-5 grid gap-4">{children}</div>
    </section>
  );
}

function Rotulado({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div>
      <p className="text-[0.8125rem] text-muted md:hidden">{rotulo}</p>
      <p className="text-[0.9375rem] text-muted md:text-navy">{children}</p>
    </div>
  );
}

function LinkEmail() {
  return (
    <a href={`mailto:${EMAIL}`} className="link">
      {EMAIL}
    </a>
  );
}
