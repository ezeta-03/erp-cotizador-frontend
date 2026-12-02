import { ChevronLeft, ChevronRight } from "lucide-react";
import styles from "./SelectorMes.module.scss";

// Nombres de mes en español (no dependen del idioma del navegador).
const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

const mesActualLima = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Lima" }).slice(0, 7);

// Selector de mes en español. value y onChange usan "aaaa-mm". No permite meses posteriores al actual.
export default function SelectorMes({ value, onChange, label = "Mes", maxMes = mesActualLima() }) {
  const [anio, mes] = value.split("-").map(Number);
  const [maxAnio, maxMesNum] = maxMes.split("-").map(Number);
  const esMaximo = anio === maxAnio && mes === maxMesNum;
  const anios = [];
  for (let a = maxAnio - 3; a <= maxAnio; a++) anios.push(a);

  const ir = (a, m) => {
    let nuevoAnio = a;
    let nuevoMes = m;
    if (nuevoMes < 1) { nuevoMes = 12; nuevoAnio -= 1; }
    if (nuevoMes > 12) { nuevoMes = 1; nuevoAnio += 1; }
    const v = `${nuevoAnio}-${String(nuevoMes).padStart(2, "0")}`;
    if (v <= maxMes) onChange(v);
  };

  return (
    <div className={styles.wrap} role="group" aria-label={label}>
      <button type="button" className={styles.flecha} onClick={() => ir(anio, mes - 1)} aria-label="Mes anterior">
        <ChevronLeft size={16} />
      </button>
      <select className={styles.select} value={mes} onChange={(e) => ir(anio, Number(e.target.value))} aria-label={`${label}: mes`}>
        {MESES.map((nombre, i) => <option key={nombre} value={i + 1}>{nombre}</option>)}
      </select>
      <select className={styles.select} value={anio} onChange={(e) => ir(Number(e.target.value), mes)} aria-label={`${label}: año`}>
        {anios.map((a) => <option key={a} value={a}>{a}</option>)}
      </select>
      <button type="button" className={styles.flecha} onClick={() => ir(anio, mes + 1)} disabled={esMaximo} aria-label="Mes siguiente">
        <ChevronRight size={16} />
      </button>
    </div>
  );
}
