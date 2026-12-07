import { cn } from "@/lib/utils";

const BASE =
  "inline-flex items-center justify-center gap-2.5 rounded-full border-[1.5px] border-transparent px-6 py-3.5 text-[0.9375rem] leading-none font-semibold transition-colors duration-200 ease-out-expo cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 [&_svg]:size-4 [&_svg]:transition-transform [&_svg]:duration-300 [&_svg]:ease-out-expo hover:[&_svg]:translate-x-0.5";

const VARIANTES = {
  /** Ação principal sobre fundo claro. */
  azul: "bg-navy text-white hover:bg-navy-700",
  /** Ação principal dentro de blocos azuis. */
  dourado: "bg-gold text-navy hover:bg-gold-300",
  /** Ação secundária sobre fundo claro. */
  contorno: "border-navy text-navy hover:bg-navy hover:text-white",
  /** Ação secundária dentro de blocos azuis. */
  contornoClaro: "border-white/70 text-white hover:bg-white hover:text-navy",
} as const;

export function botao(variante: keyof typeof VARIANTES, className?: string) {
  return cn(BASE, VARIANTES[variante], className);
}
