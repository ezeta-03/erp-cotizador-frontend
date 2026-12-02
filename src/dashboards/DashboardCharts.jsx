// Gráficas de los dashboards (Recharts). Colores de la paleta de referencia,
// leídos de los tokens de _theme.scss (--chart-1 … --chart-5, acento y semánticos).
import {
  ResponsiveContainer, AreaChart, Area, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend, PieChart, Pie, Cell,
} from "recharts";
import { token } from "../styles/tokens";
import { soles, solesCompacto } from "../utils/formato";
import styles from "./DashboardCharts.module.scss";
import { toneColor } from "./tono";

const col = {
  acento:  () => token("--chart-1") || "#f6671e",
  petroleo: () => token("--chart-2") || "#1e4a5c",
  pizarra: () => token("--chart-3") || "#64748b",
  ambar:   () => token("--chart-4") || "#d97706",
  gris:    () => token("--chart-5") || "#cbd5e1",
  grid:    () => token("--color-border") || "#e6e9f0",
  texto:   () => token("--color-text3") || "#6b7480",
};

const tooltipStyle = () => ({
  background: token("--color-surface") || "#fff",
  border: `1px solid ${col.grid()}`,
  borderRadius: 8,
  fontSize: 12,
  boxShadow: "0 4px 16px -6px rgba(22,26,31,0.15)",
});

/** Área de cotizaciones por día: aprobadas (acento) y enviadas (petróleo). */
export function CotizacionesPorDiaChart({ data = [] }) {
  if (!data.length) return <p className={styles.vacio}>Sin cotizaciones en el periodo</p>;
  return (
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart data={data} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
        <defs>
          <linearGradient id="gAprobadas" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={col.acento()} stopOpacity={0.35} />
            <stop offset="100%" stopColor={col.acento()} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={col.grid()} strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="dia" tickFormatter={(d) => `${d}`} tick={{ fill: col.texto(), fontSize: 11 }} axisLine={false} tickLine={false} />
        <YAxis allowDecimals={false} tick={{ fill: col.texto(), fontSize: 11 }} axisLine={false} tickLine={false} />
        <Tooltip contentStyle={tooltipStyle()} labelFormatter={(d) => `Día ${d}`} />
        <Legend verticalAlign="top" align="right" iconType="circle" wrapperStyle={{ fontSize: 12 }} />
        <Area type="monotone" dataKey="totalEnviadas" name="Enviadas" stroke={col.petroleo()} strokeWidth={2} fill="none" />
        <Area type="monotone" dataKey="totalAprobadas" name="Aprobadas" stroke={col.acento()} strokeWidth={2} fill="url(#gAprobadas)" />
      </AreaChart>
    </ResponsiveContainer>
  );
}

/** Donut de meta: avance contra lo que falta, con el porcentaje en el centro. */
export function MetaDonut({ meta = 0, avance = 0, titulo }) {
  const pct = meta > 0 ? (avance / meta) * 100 : 0;
  const color = toneColor(pct);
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
            <Cell fill={token("--color-surface3") || "#e6e9f0"} />
          </Pie>
          <Tooltip formatter={(v) => soles(v)} contentStyle={tooltipStyle()} />
        </PieChart>
      </ResponsiveContainer>
      <div className={styles.donutCentro}>
        <span className={styles.donutPct} style={{ color }}>{pct.toFixed(0)}%</span>
        <span className={styles.donutLbl}>{titulo || "de la meta"}</span>
      </div>
    </div>
  );
}

/** Columnas por vendedor: meta (gris) frente a aprobado (petróleo). */
export function VendedoresChart({ data = [] }) {
  if (!data.length) return <p className={styles.vacio}>Sin vendedores con meta asignada</p>;
  const filas = data.map((v) => ({
    nombre: (v.vendedor || "").split(" ")[0],
    Meta: v.meta,
    Aprobado: v.avance,
  }));
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={filas} margin={{ top: 10, right: 8, left: -8, bottom: 0 }} barGap={4}>
        <CartesianGrid stroke={col.grid()} strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="nombre" tick={{ fill: col.texto(), fontSize: 12 }} axisLine={false} tickLine={false} />
        <YAxis tickFormatter={(v) => solesCompacto(v)} tick={{ fill: col.texto(), fontSize: 11 }} axisLine={false} tickLine={false} width={70} />
        <Tooltip formatter={(v) => soles(v)} contentStyle={tooltipStyle()} cursor={{ fill: "rgba(0,0,0,0.03)" }} />
        <Legend verticalAlign="top" align="right" iconType="circle" wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="Meta" fill={col.gris()} radius={[6, 6, 0, 0]} maxBarSize={36} />
        <Bar dataKey="Aprobado" fill={col.petroleo()} radius={[6, 6, 0, 0]} maxBarSize={36} />
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Donut de distribución (cantidad por estado). items: [{ name, value, color }] */
export function DistribucionDonut({ items = [], formato = (v) => v }) {
  const total = items.reduce((s, i) => s + (i.value || 0), 0);
  return (
    <div className={styles.donutWrap}>
      <ResponsiveContainer width="100%" height={200}>
        <PieChart>
          <Pie data={items} dataKey="value" innerRadius="62%" outerRadius="90%" paddingAngle={2} stroke="none" isAnimationActive={false}>
            {items.map((i) => <Cell key={i.name} fill={i.color} />)}
          </Pie>
          <Tooltip formatter={(v) => formato(v)} contentStyle={tooltipStyle()} />
        </PieChart>
      </ResponsiveContainer>
      <div className={styles.donutCentro}>
        <span className={styles.donutPct}>{total}</span>
        <span className={styles.donutLbl}>total</span>
      </div>
      <ul className={styles.leyenda}>
        {items.map((i) => (
          <li key={i.name}>
            <span className={styles.swatch} style={{ background: i.color }} />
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
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={items} layout="vertical" margin={{ top: 4, right: 16, left: 4, bottom: 0 }}>
        <CartesianGrid stroke={col.grid()} strokeDasharray="3 3" horizontal={false} />
        <XAxis type="number" tickFormatter={(v) => solesCompacto(v)} tick={{ fill: col.texto(), fontSize: 11 }} axisLine={false} tickLine={false} />
        <YAxis type="category" dataKey="name" width={110} tick={{ fill: col.texto(), fontSize: 12 }} axisLine={false} tickLine={false} />
        <Tooltip formatter={(v) => soles(v)} contentStyle={tooltipStyle()} cursor={{ fill: "rgba(0,0,0,0.03)" }} />
        <Bar dataKey="monto" radius={[0, 6, 6, 0]} maxBarSize={28}>
          {items.map((i) => <Cell key={i.name} fill={i.color} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
