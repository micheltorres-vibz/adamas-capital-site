import type { ReactNode } from "react";
import { createFileRoute } from "@tanstack/react-router";

import { PAGINAS } from "@/lib/paginas";
import { headDaPagina } from "@/lib/seo";

const ATUALIZACAO = "23 de dezembro de 2026";
const EMAIL = "privacidade@adamascapital.com.br";

export const Route = createFileRoute("/politica-de-privacidade")({
  head: () => headDaPagina(PAGINAS.politicaDePrivacidade),
  component: PaginaPrivacidade,
});

function PaginaPrivacidade() {
  return (
    <section className="container-site py-12 md:py-16">
      <div className="max-w-[46rem]">
        <header>
          <h1 className="titulo text-[2.375rem] text-balance sm:text-5xl lg:text-[3.4rem]">
            Política de Privacidade
          </h1>
          <p className="mt-5 text-lg text-muted">
            Explicamos aqui, de forma direta, o que acontece com as suas informações quando você
            visita o site da Adamas Capital, faz uma simulação, preenche um formulário ou conversa
            no chat, de acordo com a Lei Geral de Proteção de Dados Pessoais (Lei nº 13.709/2018, a
            LGPD).
          </p>
          <p className="mt-4 text-[0.875rem] text-muted">Última atualização: {ATUALIZACAO}</p>
        </header>

        <div className="mt-12 grid gap-12">
          <Secao numero={1} id="quem-somos" titulo="Quem somos">
            <p>
              Este site é da <strong className="font-semibold">ADAMAS INTERMEDIAÇÕES LTDA.</strong>,
              que atua com a marca Adamas Capital, inscrita no CNPJ sob o nº 55.716.712/0001-01, com
              sede na Rua Pedro Carlos de Souza, 84, sala 209, Ilha de Santa Maria, Vitória (ES). É
              ela a responsável pelas informações descritas nesta política.
            </p>
          </Secao>

          <Secao numero={2} id="monitoramento" titulo="Monitoramos o tráfego do site">
            <p>
              Medimos as visitas ao site para fins de estatística: quantas pessoas chegam, de onde
              vêm, quais páginas veem e quais campanhas trouxeram cada visita. Isso nos ajuda a
              melhorar o site e os nossos anúncios.
            </p>
            <p>
              Para isso usamos ferramentas do Google (como o Google Analytics) e de plataformas de
              anúncio (como a Meta), que gravam cookies no seu navegador{" "}
              <strong className="font-semibold">somente se você permitir</strong> no aviso que
              aparece na primeira visita. Recusar não muda nada no uso do site, e você pode mudar a
              sua escolha quando quiser em &ldquo;Preferências de cookies&rdquo;, no rodapé.
            </p>
            <p>Essa medição não inclui o seu nome, telefone ou e-mail.</p>
            <p>
              Com a mesma permissão, registramos as palavras buscadas na página de perguntas
              frequentes que não encontraram resposta, sem números nem endereços de e-mail, para
              escrever novas respostas.
            </p>
          </Secao>

          <Secao numero={3} id="formularios" titulo="Formulários, simulações e chat">
            <p>
              Quando você faz uma simulação ou um diagnóstico, ou preenche um formulário de contato,
              as informações que você digita ficam gravadas conosco: nome, telefone ou WhatsApp,
              e-mail (quando informado), o que você procura e os dados da simulação.
            </p>
            <p>
              No chat, quem responde primeiro é um assistente virtual com inteligência artificial.
              Ficam gravados os dados de contato que você informar e a conversa. O chat só grava
              cookies no seu navegador se você o usar, para continuar a conversa de onde ela parou.
            </p>
            <p>
              Essas informações são registradas no sistema interno da Adamas Capital, de acesso
              restrito à nossa equipe. Com elas,{" "}
              <strong className="font-semibold">
                alguém da equipe pode entrar em contato com você
              </strong>{" "}
              pelo telefone, WhatsApp ou e-mail informado, para atender o seu pedido, acompanhar a
              negociação, retomar a conversa mais adiante e, se você se tornar cliente, cuidar do
              seu relacionamento conosco. Não usamos esses dados para nenhuma outra finalidade.
            </p>
            <p>
              Guardamos as informações pelo tempo necessário ao atendimento, ao acompanhamento
              comercial, à gestão do relacionamento com clientes e às obrigações legais, e as
              protegemos com medidas de segurança adequadas. Se não quiser mais receber contato,
              basta pedir, como explicado em{" "}
              <a href="#direitos" className="link">
                Seus direitos
              </a>
              .
            </p>
          </Secao>

          <Secao numero={4} id="compartilhamento" titulo="Não compartilhamos as suas informações">
            <p>
              A Adamas Capital{" "}
              <strong className="font-semibold">
                jamais vende, divulga ou compartilha as suas informações
              </strong>{" "}
              com outras empresas.
            </p>
            <p>
              Os únicos que têm acesso a elas são a nossa equipe e os serviços de tecnologia que
              usamos para manter o site e o atendimento funcionando, que tratam os dados apenas em
              nosso nome. Se você decidir seguir com uma proposta junto a uma administradora de
              consórcio ou outra instituição, os seus dados só são levados a ela com a sua
              autorização. Fora disso, só os forneceremos se uma lei ou uma ordem judicial exigir.
            </p>
          </Secao>

          <Secao numero={5} id="direitos" titulo="Seus direitos">
            <p>
              Você pode, a qualquer momento e sem custo, pedir para saber quais informações suas
              temos, corrigi-las, apagá-las ou deixar de receber contato. Basta escrever para{" "}
              <LinkEmail />. Respondemos em até 15 dias e, para a sua segurança, podemos pedir uma
              confirmação de identidade.
            </p>
            <p>
              Se não ficar satisfeito com a nossa resposta, você também pode procurar a Autoridade
              Nacional de Proteção de Dados (
              <a
                href="https://www.gov.br/anpd"
                target="_blank"
                rel="noopener noreferrer"
                className="link"
              >
                ANPD
              </a>
              ).
            </p>
          </Secao>

          <Secao numero={6} id="contato" titulo="Contato e atualizações">
            <p>
              Dúvidas ou pedidos sobre privacidade podem ser enviados para <LinkEmail />. Esta
              política pode ser atualizada; a data da última versão fica sempre no topo da página.
            </p>
          </Secao>
        </div>
      </div>
    </section>
  );
}

function Secao({
  numero,
  id,
  titulo,
  children,
}: {
  numero: number;
  id: string;
  titulo: string;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-titulo`} className="scroll-mt-6">
      <h2
        id={`${id}-titulo`}
        className="flex items-baseline gap-3 border-t-[1.5px] border-navy pt-5 text-2xl leading-snug font-semibold"
      >
        <span className="text-[1.0625rem] text-gold-700 tabular-nums">{numero}.</span>
        {titulo}
      </h2>
      <div className="texto-legal mt-5 grid gap-4">{children}</div>
    </section>
  );
}

function LinkEmail() {
  return (
    <a href={`mailto:${EMAIL}`} className="link">
      {EMAIL}
    </a>
  );
}
