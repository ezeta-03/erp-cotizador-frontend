// Paleta de las gráficas de Finanzas: tokens --chart-* de _theme.scss (acepta var() en atributos SVG).
export const FIN = {
  acento: "var(--chart-1)",
  secundario: "var(--chart-2)",
  tinta: "var(--color-text1)",
  tenue: "var(--color-text3)",
  grid: "var(--color-border2)",
  cursor: "var(--color-hover)",
};

// Series de donas y leyendas, en orden de uso.
export const DONA = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];

// Rampa de severidad (antigüedad: de lo más reciente a lo más vencido).
export const RAMPA = ["var(--chart-5)", "var(--chart-3)", "var(--color-warning)", "var(--color-accent)", "var(--color-danger)"];
