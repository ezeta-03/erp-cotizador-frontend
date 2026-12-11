import Ayuda from "../ayuda/Ayuda";
import styles from "./finanzas.module.scss";

// Tarjeta KPI (patrón .sh-kpi de _components.scss).
// destacada: acento sutil en la tarjeta principal. alerta: valor en rojo. ayuda: concepto del «?».
// Si el valor trae dos monedas unidas por « · », la segunda va debajo en tamaño menor.
export function KpiFinanzas({ label, valor, nota, icono, ayuda, destacada = false, alerta = false }) {
  const clases = ["sh-kpi", destacada && "sh-kpi-feature", alerta && "sh-kpi-alert"].filter(Boolean).join(" ");
  const partes = typeof valor === "string" && valor.includes(" · ") ? valor.split(" · ") : null;
  return (
    <div className={clases}>
      <div className="sh-kpi-head">
        <span className="sh-kpi-label">{label}{ayuda && <Ayuda concepto={ayuda} />}</span>
        {icono && <span className="sh-kpi-icon">{icono}</span>}
      </div>
      {partes ? (
        <>
          <span className="sh-kpi-value">{partes[0]}</span>
          {partes.slice(1).map((p) => <span key={p} className="sh-kpi-value sh-kpi-value-sm">{p}</span>)}
        </>
      ) : (
        <span className="sh-kpi-value">{valor}</span>
      )}
      {nota && <span className="sh-kpi-sub">{nota}</span>}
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
