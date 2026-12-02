import Ayuda from "../ayuda/Ayuda";
import styles from "./finanzas.module.scss";

// Tarjeta KPI con el look del dashboard de Finanzas.
// destacada: fondo naranja (la métrica principal). alerta: valor en rojo. ayuda: concepto del «?».
export function KpiFinanzas({ label, valor, nota, icono, ayuda, destacada = false, alerta = false }) {
  const clases = [styles.kpi, destacada && styles.kpiDestacada, alerta && styles.kpiAlerta].filter(Boolean).join(" ");
  return (
    <div className={clases}>
      <div className={styles.kpiHead}>
        <span className={styles.kpiLabel}>{label}{ayuda && <Ayuda concepto={ayuda} inverso={destacada} />}</span>
        {icono && <span className={styles.kpiIcon}>{icono}</span>}
      </div>
      <span className={styles.kpiValor}>{valor}</span>
      {nota && <span className={styles.kpiNota}>{nota}</span>}
    </div>
  );
}

// Contenedor de una gráfica con título y subtítulo.
export function TarjetaGrafica({ titulo, sub, ayuda, children }) {
  return (
    <section className={styles.card}>
      <div className={styles.cardHead}>
        <h2 className={styles.cardTitle}>{titulo}{ayuda && <Ayuda concepto={ayuda} />}</h2>
        {sub && <p className={styles.cardSub}>{sub}</p>}
      </div>
      {children}
    </section>
  );
}
