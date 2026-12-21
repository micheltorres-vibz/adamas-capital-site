import { Logo } from "@/components/layout/Logo";
import { GTM_ATIVO, abrirPreferenciasDeCookies } from "@/lib/gtm";
import { NAVEGACAO } from "@/lib/conteudo";

export function Footer() {
  return (
    <footer className="sobre-azul bg-navy-950 text-mist">
      <div className="container-site flex flex-col gap-10 py-14 md:flex-row md:items-start md:justify-between">
        <div className="max-w-sm">
          <Logo fundo="escuro" className="h-11 w-auto" />
          <p className="mt-5 text-[0.9375rem]">
            Operações financeiras com consórcios, home equity e produtos derivados do sistema de
            consórcios.
          </p>
        </div>
        <nav aria-label="Rodapé">
          <ul className="grid gap-3 text-[0.9375rem] font-medium text-white">
            {[...NAVEGACAO, { href: "/#contato", rotulo: "Contato" }].map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  className="underline-offset-8 decoration-gold decoration-[1.5px] hover:underline"
                >
                  {item.rotulo}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="border-t border-white/10">
        <div className="container-site flex flex-col gap-2 py-6 text-[0.8125rem] md:flex-row md:justify-between">
          <div className="grid gap-2">
            <p>© {new Date().getFullYear()} Adamas Capital. Todos os direitos reservados.</p>
            <p>ADAMAS INTERMEDIAÇÕES LTDA. · CNPJ 55.716.712/0001-01 · Vitória (ES)</p>
          </div>
          <div className="grid gap-2 md:text-right">
            <p>
              <a
                href="/politica-de-privacidade"
                className="font-medium text-white underline-offset-8 decoration-gold decoration-[1.5px] hover:underline"
              >
                Política de Privacidade
              </a>
              {GTM_ATIVO ? (
                <>
                  <span aria-hidden="true"> · </span>
                  <button
                    type="button"
                    onClick={abrirPreferenciasDeCookies}
                    className="cursor-pointer font-medium text-white underline-offset-8 decoration-gold decoration-[1.5px] hover:underline"
                  >
                    Preferências de cookies
                  </button>
                </>
              ) : null}
            </p>
            <p>Operações sujeitas a análise e aprovação das instituições parceiras.</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
