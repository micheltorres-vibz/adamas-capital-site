import { Logo } from "@/components/layout/Logo";
import { botao } from "@/components/ui/botao";
import { NAVEGACAO } from "@/lib/conteudo";

export function Header() {
  return (
    <header className="border-b border-line">
      <div className="container-site flex items-center gap-4 py-4 md:gap-7">
        <a href="/" aria-label="Adamas Capital — página inicial" className="shrink-0">
          <Logo className="h-8 w-auto md:h-10" />
        </a>
        <nav aria-label="Principal" className="ml-auto hidden lg:block">
          <ul className="flex gap-7 text-[0.9375rem] font-medium">
            {NAVEGACAO.map((item) => (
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
        <a
          href="/#contato"
          className={botao("azul", "ml-auto px-4 py-3 text-sm whitespace-nowrap md:px-4.5 lg:ml-0")}
        >
          Falar com especialista
        </a>
      </div>
    </header>
  );
}
