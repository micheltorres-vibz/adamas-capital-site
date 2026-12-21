import { cn } from "@/lib/utils";

/**
 * Rótulo em caixa alta acima do título de cada seção da página Quem Somos (pedido
 * do briefing da página, 21/12/2026). Mesmo desenho do rótulo da home, com um
 * filete curto à frente. Dentro do azul fica dourado; no claro, `gold-700`.
 */
export function Rotulo({
  children,
  sobreAzul = false,
  className,
}: {
  children: React.ReactNode;
  sobreAzul?: boolean;
  className?: string;
}) {
  return (
    <p
      className={cn(
        "flex items-center gap-3 text-[0.75rem] font-semibold tracking-[0.12em] uppercase sm:text-[0.8125rem]",
        sobreAzul ? "text-gold" : "text-gold-700",
        className,
      )}
    >
      <span aria-hidden="true" className="h-px w-6 bg-current" />
      {children}
    </p>
  );
}
