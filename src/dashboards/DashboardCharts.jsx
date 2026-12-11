// Gráficas de los dashboards (Recharts). Colores de la paleta de referencia,
// leídos de los tokens de _theme.scss (--chart-1 … --chart-5, acento y semánticos).
import {
  ResponsiveContainer, LineChart, Line, BarChart, Bar, XAxis, YAxis, LabelList,
  CartesianGrid, Tooltip, Legend, PieChart, Pie, Cell,
} from "recharts";
import { token } from "../styles/tokens";
import { soles, solesCompacto } from "../utils/formato";
import styles from "./DashboardCharts.module.scss";
import { coloresDona, indiceMax } from "../components/finanzas/paleta";

const col = {
  acento:  () => token("--chart-1"),
  gris:    () => token("--chart-5"),
  grisOscuro: () => token("--chart-3"),
  grid:    () => token("--color-border2"),
  texto:   () => token("--color-text3"),
  tinta:   () => token("--color-text1"),
  hover:   () => token("--color-hover"),
};

const tooltipStyle = () => ({
  background: token("--color-surface"),
  border: `1px solid ${token("--color-border")}`,
  borderRadius: 8,
  fontSize: 12,
  boxShadow: "var(--shadow-soft)",
});
const tooltipProps = () => ({ contentStyle: tooltipStyle(), isAnimationActive: false });
const eje = () => ({ tick: { fill: col.texto(), fontSize: 11 }, axisLine: false, tickLine: false });
const leyenda = () => ({ verticalAlign: "top", align: "right", iconType: "square", iconSize: 8, wrapperStyle: { fontSize: 11, color: col.texto() } });

/** Líneas de cotizaciones por día: aprobadas (acento) y enviadas (gris), con punto solo en el último día. */
export function CotizacionesPorDiaChart({ data = [] }) {
  if (!data.length) return <p className={styles.vacio}>Sin cotizaciones en el periodo</p>;
  const ultimo = data.length - 1;
  const puntoFinal = (color) => ({ cx, cy, index }) => (
    index === ultimo ? <circle key={index} cx={cx} cy={cy} r={3} fill={color} stroke="none" /> : <g key={index} />
  );
  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={data} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
        <CartesianGrid stroke={col.grid()} vertical={false} />
        <XAxis dataKey="dia" tickFormatter={(d) => `${d}`} {...eje()} />
        <YAxis allowDecimals={false} {...eje()} />
        <Tooltip {...tooltipProps()} labelFormatter={(d) => `Día ${d}`} cursor={{ stroke: col.grid() }} />
        <Legend {...leyenda()} />
        <Line type="monotone" dataKey="totalEnviadas" name="Enviadas" stroke={col.grisOscuro()} strokeWidth={1.5} dot={puntoFinal(col.grisOscuro())} activeDot={{ r: 3 }} isAnimationActive={false} />
        <Line type="monotone" dataKey="totalAprobadas" name="Aprobadas" stroke={col.acento()} strokeWidth={2} dot={puntoFinal(col.acento())} activeDot={{ r: 3 }} isAnimationActive={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

/** Donut de meta: avance contra lo que falta, con el porcentaje en el centro. */
export function MetaDonut({ meta = 0, avance = 0, titulo }) {
  const pct = meta > 0 ? (avance / meta) * 100 : 0;
  const color = meta > 0 ? col.acento() : col.gris();
  const data = [
    { name: "Aprobado", value: Math.min(avance, meta || avance) },
    { name: "Falta", value: Math.max(meta - avance, 0) },
  ];
  return (
    <div className={styles.donutWrap}>
      <ResponsiveContainer width="100%" height={220}>
        <PieChart>
          <Pie data={data} dataKey="value" innerRadius="72%" outerRadius="96%" startAngle={90} endAngle={-270} stroke="none" isAnimationActive={false}>
            <Cell fill={color} />
            <Cell fill={col.gris()} />
          </Pie>
          <Tooltip formatter={(v) => soles(v)} {...tooltipProps()} />
        </PieChart>
      </ResponsiveContainer>
      <div className={styles.donutCentro}>
        <span className={styles.donutPct}>{pct.toFixed(0)}%</span>
        <span className={styles.donutLbl}>{titulo || "de la meta"}</span>
      </div>
    </div>
  );
}

/** Columnas por vendedor: meta (gris) frente a aprobado (acento). */
export function VendedoresChart({ data = [] }) {
  if (!data.length) return <p className={styles.vacio}>Sin vendedores con meta asignada</p>;
  const filas = data.map((v) => ({
    nombre: (v.vendedor || "").split(" ")[0],
    Meta: v.meta,
    Aprobado: v.avance,
  }));
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={filas} margin={{ top: 10, right: 8, left: -8, bottom: 0 }} barGap={2}>
        <CartesianGrid stroke={col.grid()} vertical={false} />
        <XAxis dataKey="nombre" {...eje()} />
        <YAxis tickFormatter={(v) => solesCompacto(v)} width={70} {...eje()} />
        <Tooltip formatter={(v) => soles(v)} {...tooltipProps()} cursor={{ fill: col.hover() }} />
        <Legend {...leyenda()} />
        <Bar dataKey="Meta" fill={col.gris()} radius={[2, 2, 0, 0]} maxBarSize={24} isAnimationActive={false} />
        <Bar dataKey="Aprobado" fill={col.acento()} radius={[2, 2, 0, 0]} maxBarSize={24} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Donut de distribución (cantidad por estado). items: [{ name, value, color }] */
export function DistribucionDonut({ items = [], formato = (v) => v }) {
  const colores = coloresDona(items.map((i) => i.value));
  const total = items.reduce((s, i) => s + (i.value || 0), 0);
  return (
    <div className={styles.donutWrap}>
      <ResponsiveContainer width="100%" height={200}>
        <PieChart>
          <Pie data={items} dataKey="value" innerRadius="62%" outerRadius="90%" paddingAngle={2} stroke="none" isAnimationActive={false}>
            {items.map((i, k) => <Cell key={i.name} fill={colores[k]} />)}
          </Pie>
          <Tooltip formatter={(v) => formato(v)} {...tooltipProps()} />
        </PieChart>
      </ResponsiveContainer>
      <div className={styles.donutCentro}>
        <span className={styles.donutPct}>{total}</span>
        <span className={styles.donutLbl}>total</span>
      </div>
      <ul className={styles.leyenda}>
        {items.map((i, k) => (
          <li key={i.name}>
            <span className={styles.swatch} style={{ background: colores[k] }} />
            <span>{i.name}</span>
            <strong>{i.value}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Barras horizontales de montos por estado. items: [{ name, monto, color }] */
export function MontosBarras({ items = [] }) {
  if (!items.length) return <p className={styles.vacio}>Sin montos registrados</p>;
  const clave = indiceMax(items, "monto");
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={items} layout="vertical" margin={{ top: 4, right: 90, left: 4, bottom: 0 }}>
        <XAxis type="number" hide />
        <YAxis type="category" dataKey="name" width={110} {...eje()} />
        <Tooltip formatter={(v) => soles(v)} {...tooltipProps()} cursor={{ fill: col.hover() }} />
        <Bar dataKey="monto" radius={[0, 2, 2, 0]} maxBarSize={20} isAnimationActive={false}>
          {items.map((i, k) => <Cell key={i.name} fill={k === clave ? col.acento() : col.gris()} />)}
          <LabelList dataKey="monto" position="right" formatter={(v) => soles(v)} style={{ fill: col.tinta(), fontSize: 11 }} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
