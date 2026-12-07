type LogoProps = {
  /** `claro`: para fundos claros. `escuro`: para blocos azuis. */
  fundo?: "claro" | "escuro";
  className?: string;
};

export function Logo({ fundo = "claro", className }: LogoProps) {
  const arquivo = fundo === "claro" ? "on-light" : "on-dark";
  return (
    <img
      src={`/brand/adamas-capital-horizontal-${arquivo}.svg`}
      alt="Adamas Capital"
      width={889}
      height={233}
      className={className}
    />
  );
}
