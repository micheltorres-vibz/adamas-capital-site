/**
 * Área ótica de cada logo, em rem². A largura sai de √(área × proporção), de
 * modo que logos compridos e logos quadrados ocupem a mesma massa. O tamanho
 * final acompanha `--escala-logo`, definida em quem exibe os logos.
 */
const AREA_LOGO = 9;

export function larguraLogo(proporcao: number, peso: number): string {
  return `calc(${(Math.sqrt(AREA_LOGO * proporcao) * peso).toFixed(2)}rem * var(--escala-logo))`;
}
