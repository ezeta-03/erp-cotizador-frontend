import { monto } from "../utils/formato";
import { TRAMOS } from "../constants/cuentas";
import { TarjetaGrafica } from "../components/finanzas/KpiFinanzas";
import { BarrasAntiguedad } from "../components/finanzas/GraficasFinanzas";

// Gráfica de antigüedad de saldos, una por moneda.
// totales: { PEN: { saldo, tramos }, USD: { ... } }
export default function Antiguedad({ titulo, totales }) {
  const monedas = Object.entries(totales || {});
  if (monedas.length === 0) return null;
  return (
    <TarjetaGrafica titulo={titulo} ayuda="antiguedad" sub={monedas.map(([m]) => (m === "USD" ? "Dólares" : "Soles")).join(" · ")}>
      {monedas.map(([moneda, t]) => (
        <div key={moneda} style={{ marginBottom: monedas.length > 1 ? "0.75rem" : 0 }}>
          {monedas.length > 1 && <p style={{ margin: "0 0 0.25rem", fontSize: "var(--text-sm)", fontWeight: 600 }}>{moneda === "USD" ? "Dólares" : "Soles"}</p>}
          <BarrasAntiguedad
            moneda={moneda}
            data={TRAMOS.map(([k, label]) => ({ tramo: label, monto: t.tramos[k] || 0 }))}
          />
          <p style={{ margin: "0.25rem 0 0", fontSize: "var(--text-xs)", color: "var(--color-text3)" }}>
            Saldo total: <strong style={{ color: "var(--color-text1)" }}>{monto(t.saldo, moneda)}</strong>
          </p>
        </div>
      ))}
    </TarjetaGrafica>
  );
}
