import { monto } from "../utils/formato";
import { TRAMOS } from "../constants/cuentas";
import { TarjetaGrafica } from "../components/finanzas/KpiFinanzas";
import { BarrasAntiguedad } from "../components/finanzas/GraficasFinanzas";
import fd from "./finanzasDrawer.module.scss";

// Gráfica de antigüedad de saldos, una por moneda.
// totales: { PEN: { saldo, tramos }, USD: { ... } }
export default function Antiguedad({ titulo, totales }) {
  const monedas = Object.entries(totales || {});
  if (monedas.length === 0) return null;
  return (
    <TarjetaGrafica titulo={titulo} ayuda="antiguedad" sub={monedas.map(([m]) => (m === "USD" ? "Dólares" : "Soles")).join(" · ")}>
      {monedas.map(([moneda, t]) => (
        <div key={moneda} className={monedas.length > 1 ? fd.bloqueMoneda : undefined}>
          {monedas.length > 1 && <p className={fd.monedaTitulo}>{moneda === "USD" ? "Dólares" : "Soles"}</p>}
          <BarrasAntiguedad
            moneda={moneda}
            data={TRAMOS.map(([k, label]) => ({ tramo: label, monto: t.tramos[k] || 0 }))}
          />
          <p className={fd.saldoNota}>
            Saldo total: <strong>{monto(t.saldo, moneda)}</strong>
          </p>
        </div>
      ))}
    </TarjetaGrafica>
  );
}
