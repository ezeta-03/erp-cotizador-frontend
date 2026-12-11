import {
  Bar, BarChart, CartesianGrid, Cell, LabelList, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { monto, solesCompacto } from "../../utils/formato";
import { EJE, FIN, LEYENDA, TOOLTIP_STYLE, coloresDona, indiceMax } from "./paleta";
import styles from "./finanzas.module.scss";

const tooltipProps = { contentStyle: TOOLTIP_STYLE, isAnimationActive: false };
const etiquetaValor = { fill: FIN.tinta, fontSize: 11 };

/** Entradas (acento) frente a salidas (gris) por mes. data: [{ mes, entradas, salidas }] */
export function EntradasSalidas({ data = [], moneda = "PEN" }) {
  if (!data.length) return <p className={styles.vacio}>Sin movimientos en el periodo</p>;
  const fmt = (v) => monto(v, moneda);
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} margin={{ top: 10, right: 8, left: -8, bottom: 0 }} barGap={2}>
        <CartesianGrid stroke={FIN.grid} vertical={false} />
        <XAxis dataKey="mes" {...EJE} />
        <YAxis tickFormatter={(v) => solesCompacto(v)} width={70} {...EJE} />
        <Tooltip formatter={fmt} {...tooltipProps} cursor={{ fill: FIN.cursor }} />
        <Legend {...LEYENDA} />
        <Bar dataKey="entradas" name="Entradas" fill={FIN.acento} radius={[2, 2, 0, 0]} maxBarSize={24} isAnimationActive={false} />
        <Bar dataKey="salidas" name="Salidas" fill={FIN.gris} radius={[2, 2, 0, 0]} maxBarSize={24} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Montos por grupo (ingresos, costo, gasto). data: [{ nombre, valor }] */
export function BarrasGrupos({ data = [], moneda = "PEN" }) {
  if (!data.length) return <p className={styles.vacio}>Sin montos en el periodo</p>;
  const clave = indiceMax(data, "valor");
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} margin={{ top: 10, right: 8, left: -8, bottom: 0 }}>
        <CartesianGrid stroke={FIN.grid} vertical={false} />
        <XAxis dataKey="nombre" {...EJE} />
        <YAxis tickFormatter={(v) => solesCompacto(v)} width={70} {...EJE} />
        <Tooltip formatter={(v) => monto(v, moneda)} {...tooltipProps} cursor={{ fill: FIN.cursor }} />
        <Bar dataKey="valor" radius={[2, 2, 0, 0]} maxBarSize={24} isAnimationActive={false}>
          {data.map((d, i) => <Cell key={d.nombre} fill={i === clave ? FIN.acento : FIN.gris} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Dona de saldos por cuenta. items: [{ name, value }] */
export function DonaSaldos({ items = [], moneda = "PEN" }) {
  if (!items.length) return <p className={styles.vacio}>No hay cuentas con saldo</p>;
  const colores = coloresDona(items.map((d) => d.value));
  return (
    <>
      <ResponsiveContainer width="100%" height={190}>
        <PieChart>
          <Pie data={items} dataKey="value" innerRadius="62%" outerRadius="90%" paddingAngle={2} stroke="none" isAnimationActive={false}>
            {items.map((d, i) => <Cell key={d.name} fill={colores[i]} />)}
          </Pie>
          <Tooltip formatter={(v) => monto(v, moneda)} {...tooltipProps} />
        </PieChart>
      </ResponsiveContainer>
      <ul className={styles.leyenda}>
        {items.map((d, i) => (
          <li key={d.name}>
            <span className={styles.swatch} style={{ background: colores[i] }} />
            <span>{d.name}</span>
            <strong>{monto(d.value, moneda)}</strong>
          </li>
        ))}
      </ul>
    </>
  );
}

/** Antigüedad: barras por tramo de vencimiento, con el valor al lado. data: [{ tramo, monto }] */
export function BarrasAntiguedad({ data = [], moneda = "PEN" }) {
  const clave = indiceMax(data, "monto");
  return (
    <ResponsiveContainer width="100%" height={180}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 80, left: 4, bottom: 0 }}>
        <XAxis type="number" hide />
        <YAxis type="category" dataKey="tramo" width={100} {...EJE} tick={{ fill: FIN.tenue, fontSize: 11 }} />
        <Tooltip formatter={(v) => monto(v, moneda)} {...tooltipProps} cursor={{ fill: FIN.cursor }} />
        <Bar dataKey="monto" radius={[0, 2, 2, 0]} maxBarSize={20} isAnimationActive={false}>
          {data.map((d, i) => <Cell key={d.tramo} fill={i === clave ? FIN.acento : FIN.gris} />)}
          <LabelList dataKey="monto" position="right" formatter={(v) => monto(v, moneda)} style={etiquetaValor} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
