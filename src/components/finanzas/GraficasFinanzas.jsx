import {
  Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { monto, solesCompacto } from "../../utils/formato";
import { DONA, FIN, RAMPA } from "./paleta";
import styles from "./finanzas.module.scss";

const tooltipStyle = {
  background: "#ffffff",
  border: `1px solid ${FIN.durazno}`,
  borderRadius: 8,
  fontSize: 12,
  boxShadow: "0 4px 16px -6px rgba(22,26,31,0.15)",
};
const ejes = { tick: { fill: FIN.tenue, fontSize: 11 }, axisLine: false, tickLine: false };

/** Entradas (naranja) frente a salidas (durazno) por mes. data: [{ mes, entradas, salidas }] */
export function EntradasSalidas({ data = [], moneda = "PEN" }) {
  if (!data.length) return <p className={styles.vacio}>Sin movimientos en el periodo</p>;
  const fmt = (v) => monto(v, moneda);
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} margin={{ top: 10, right: 8, left: -8, bottom: 0 }} barGap={4}>
        <CartesianGrid stroke={FIN.grid} strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="mes" tick={{ fill: FIN.tenue, fontSize: 12 }} axisLine={false} tickLine={false} />
        <YAxis tickFormatter={(v) => solesCompacto(v)} width={70} {...ejes} />
        <Tooltip formatter={fmt} contentStyle={tooltipStyle} cursor={{ fill: "rgba(246,103,30,0.06)" }} />
        <Bar dataKey="entradas" name="Entradas" fill={FIN.acento} radius={[6, 6, 0, 0]} maxBarSize={30} />
        <Bar dataKey="salidas" name="Salidas" fill={FIN.durazno} stroke={FIN.acento} strokeWidth={1} radius={[6, 6, 0, 0]} maxBarSize={30} />
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Montos por grupo (ingresos, costo, gasto). data: [{ nombre, valor }] */
export function BarrasGrupos({ data = [], moneda = "PEN" }) {
  if (!data.length) return <p className={styles.vacio}>Sin montos en el periodo</p>;
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} margin={{ top: 10, right: 8, left: -8, bottom: 0 }}>
        <CartesianGrid stroke={FIN.grid} strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="nombre" tick={{ fill: FIN.tenue, fontSize: 12 }} axisLine={false} tickLine={false} />
        <YAxis tickFormatter={(v) => solesCompacto(v)} width={70} {...ejes} />
        <Tooltip formatter={(v) => monto(v, moneda)} contentStyle={tooltipStyle} cursor={{ fill: "rgba(246,103,30,0.06)" }} />
        <Bar dataKey="valor" radius={[6, 6, 0, 0]} maxBarSize={48}>
          {data.map((d, i) => <Cell key={d.nombre} fill={DONA[i % DONA.length]} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Dona de saldos por cuenta. items: [{ name, value }] */
export function DonaSaldos({ items = [], moneda = "PEN" }) {
  if (!items.length) return <p className={styles.vacio}>No hay cuentas con saldo</p>;
  return (
    <>
      <ResponsiveContainer width="100%" height={190}>
        <PieChart>
          <Pie data={items} dataKey="value" innerRadius="62%" outerRadius="90%" paddingAngle={2} stroke="none" isAnimationActive={false}>
            {items.map((d, i) => <Cell key={d.name} fill={DONA[i % DONA.length]} />)}
          </Pie>
          <Tooltip formatter={(v) => monto(v, moneda)} contentStyle={tooltipStyle} />
        </PieChart>
      </ResponsiveContainer>
      <ul className={styles.leyenda}>
        {items.map((d, i) => (
          <li key={d.name}>
            <span className={styles.swatch} style={{ background: DONA[i % DONA.length] }} />
            <span>{d.name}</span>
            <strong>{monto(d.value, moneda)}</strong>
          </li>
        ))}
      </ul>
    </>
  );
}

/** Antigüedad: barras por tramo de vencimiento. data: [{ tramo, monto }] */
export function BarrasAntiguedad({ data = [], moneda = "PEN" }) {
  return (
    <ResponsiveContainer width="100%" height={180}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, left: 4, bottom: 0 }}>
        <CartesianGrid stroke={FIN.grid} strokeDasharray="3 3" horizontal={false} />
        <XAxis type="number" tickFormatter={(v) => solesCompacto(v)} {...ejes} />
        <YAxis type="category" dataKey="tramo" width={100} tick={{ fill: FIN.tenue, fontSize: 12 }} axisLine={false} tickLine={false} />
        <Tooltip formatter={(v) => monto(v, moneda)} contentStyle={tooltipStyle} cursor={{ fill: "rgba(246,103,30,0.06)" }} />
        <Bar dataKey="monto" radius={[0, 6, 6, 0]} maxBarSize={22}>
          {data.map((d, i) => <Cell key={d.tramo} fill={RAMPA[i % RAMPA.length]} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
