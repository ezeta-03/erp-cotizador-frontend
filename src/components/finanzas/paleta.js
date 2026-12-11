// Paleta de las gráficas (Recharts): tokens --chart-* de _theme.scss (acepta var() en atributos SVG).
// Criterio: gris con un solo acento (--chart-1, que sigue a la marca).
export const FIN = {
  acento: "var(--chart-1)",
  secundario: "var(--chart-2)",
  gris: "var(--chart-5)",
  grisOscuro: "var(--chart-3)",
  tinta: "var(--color-text1)",
  tenue: "var(--color-text3)",
  grid: "var(--color-border2)",
  cursor: "var(--color-hover)",
};

// Grises de apoyo, de más oscuro a más claro (donas y series secundarias).
export const GRISES = [
  "var(--chart-3)",
  "var(--chart-5)",
  "color-mix(in srgb, var(--chart-3) 55%, white)",
  "color-mix(in srgb, var(--chart-5) 60%, var(--chart-3))",
];

// Series de donas y leyendas, en orden de uso: el acento primero, el resto en gris.
export const DONA = [FIN.acento, ...GRISES];

// Colores de una dona: el acento va a la porción de mayor valor, el resto en grises.
export function coloresDona(valores = []) {
  const max = valores.reduce((m, v, i) => (Number(v) > Number(valores[m]) ? i : m), 0);
  let g = 0;
  return valores.map((_, i) => (i === max ? FIN.acento : GRISES[g++ % GRISES.length]));
}

// Rampa de severidad (antigüedad: de lo más reciente a lo más vencido).
export const RAMPA = ["var(--chart-5)", "var(--chart-3)", "var(--color-warning)", "var(--color-accent)", "var(--color-danger)"];

// Índice del valor máximo (la barra o porción "clave").
export const indiceMax = (filas = [], clave) =>
  filas.reduce((m, f, i) => (Number(f?.[clave]) > Number(filas[m]?.[clave]) ? i : m), 0);

// Estilos comunes de Recharts.
export const TOOLTIP_STYLE = {
  background: "var(--color-surface)",
  border: "1px solid var(--color-border)",
  borderRadius: "var(--radius-md)",
  fontSize: 12,
  boxShadow: "var(--shadow-soft)",
};
export const EJE = { tick: { fill: FIN.tenue, fontSize: 11 }, axisLine: false, tickLine: false };
export const LEYENDA = { verticalAlign: "top", align: "right", iconType: "square", iconSize: 8, wrapperStyle: { fontSize: 11, color: "var(--color-text3)" } };
