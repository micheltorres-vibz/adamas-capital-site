import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, Menu, X } from "lucide-react";

import { Logo } from "@/components/layout/Logo";
import { botao } from "@/components/ui/botao";
import { menuPublicado } from "@/lib/conteudo";
import { cn } from "@/lib/utils";

const GRUPOS = menuPublicado();

export function Header() {
  const id = useId();
  const [aberto, setAberto] = useState<string | null>(null);
  const [menuMovel, setMenuMovel] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const botaoMovelRef = useRef<HTMLButtonElement>(null);

  // Fecha o painel aberto ao clicar fora ou com Esc (devolvendo o foco ao botão).
  useEffect(() => {
    if (!aberto && !menuMovel) return;
    function fora(evento: PointerEvent) {
      if (!navRef.current?.contains(evento.target as Node)) setAberto(null);
    }
    function tecla(evento: KeyboardEvent) {
      if (evento.key !== "Escape") return;
      if (aberto) {
        document.getElementById(`${id}-${aberto}-botao`)?.focus();
        setAberto(null);
      } else if (menuMovel) {
        setMenuMovel(false);
        botaoMovelRef.current?.focus();
      }
    }
    document.addEventListener("pointerdown", fora);
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("pointerdown", fora);
      document.removeEventListener("keydown", tecla);
    };
  }, [aberto, menuMovel, id]);

  return (
    <header className="relative z-30 border-b border-line bg-paper">
      <div className="container-site flex items-center gap-4 py-3.5 lg:gap-8 lg:py-4">
        <a href="/" aria-label="Adamas Capital — página inicial" className="shrink-0">
          <Logo className="h-8 w-auto lg:h-9" />
        </a>

        <nav ref={navRef} aria-label="Principal" className="ml-auto hidden lg:block">
          <ul className="flex items-center gap-1">
            {GRUPOS.map((grupo) => {
              const estaAberto = aberto === grupo.id;
              return (
                <li
                  key={grupo.id}
                  className="relative"
                  onBlur={(evento) => {
                    if (!evento.currentTarget.contains(evento.relatedTarget as Node | null)) {
                      setAberto((atual) => (atual === grupo.id ? null : atual));
                    }
                  }}
                >
                  <button
                    id={`${id}-${grupo.id}-botao`}
                    type="button"
                    aria-expanded={estaAberto}
                    aria-controls={`${id}-${grupo.id}`}
                    onClick={() => setAberto(estaAberto ? null : grupo.id)}
                    className={cn(
                      "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2.5 text-[0.9375rem] font-medium transition-colors duration-200 ease-out-expo hover:bg-stone/70",
                      estaAberto && "bg-stone/70",
                    )}
                  >
                    {grupo.rotulo}
                    <ChevronDown
                      aria-hidden="true"
                      className={cn(
                        "size-4 text-gold-700 transition-transform duration-300 ease-out-expo",
                        estaAberto && "rotate-180",
                      )}
                    />
                  </button>
                  <div
                    id={`${id}-${grupo.id}`}
                    hidden={!estaAberto}
                    className="absolute top-full left-0 mt-2 w-72 rounded-xl border border-line bg-white p-1.5 shadow-[0_24px_44px_-22px_rgb(17_27_52/0.35)]"
                  >
                    <ul>
                      {grupo.itens.map((item) => (
                        <li key={item.href}>
                          <a
                            href={item.href}
                            onClick={() => setAberto(null)}
                            className="block rounded-lg px-3.5 py-2.5 transition-colors duration-200 hover:bg-paper"
                          >
                            <span className="block text-[0.9375rem] font-semibold">
                              {item.rotulo}
                            </span>
                            {item.descricao ? (
                              <span className="mt-0.5 block text-[0.8125rem] leading-snug text-muted">
                                {item.descricao}
                              </span>
                            ) : null}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                </li>
              );
            })}
          </ul>
        </nav>

        <a
          href="/#contato"
          className={botao(
            "contorno",
            "hidden px-4.5 py-3 text-sm whitespace-nowrap lg:inline-flex",
          )}
        >
          Falar com especialista
        </a>

        <button
          ref={botaoMovelRef}
          type="button"
          aria-expanded={menuMovel}
          aria-controls={`${id}-movel`}
          onClick={() => setMenuMovel((v) => !v)}
          className="ml-auto inline-flex cursor-pointer items-center gap-2 rounded-full border-[1.5px] border-line px-3.5 py-2.5 text-sm font-semibold transition-colors duration-200 hover:border-navy lg:hidden"
        >
          {menuMovel ? (
            <X aria-hidden="true" className="size-4" />
          ) : (
            <Menu aria-hidden="true" className="size-4" />
          )}
          Menu
        </button>
      </div>

      <div
        id={`${id}-movel`}
        hidden={!menuMovel}
        className="absolute inset-x-0 top-full border-y border-line bg-paper shadow-[0_24px_44px_-28px_rgb(17_27_52/0.4)] lg:hidden"
      >
        <nav
          aria-label="Principal no celular"
          className="container-site grid gap-6 py-6 sm:grid-cols-2"
        >
          {GRUPOS.map((grupo) => (
            <div key={grupo.id}>
              <p className="text-[0.8125rem] font-semibold text-gold-700">{grupo.rotulo}</p>
              <ul className="mt-1.5">
                {grupo.itens.map((item) => (
                  <li key={item.href}>
                    <a
                      href={item.href}
                      onClick={() => setMenuMovel(false)}
                      className="block py-2 text-[1.0625rem] font-medium"
                    >
                      {item.rotulo}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <div className="container-site pb-6">
          <a
            href="/#contato"
            onClick={() => setMenuMovel(false)}
            className={botao("azul", "w-full")}
          >
            Falar com especialista
          </a>
        </div>
      </div>
    </header>
  );
}
