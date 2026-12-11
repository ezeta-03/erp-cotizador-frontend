import { Fragment, useEffect, useState } from "react";
import { ArrowLeftRight, ChevronDown, ChevronRight, FileSpreadsheet, FileText, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import { KpiFinanzas, TarjetaGrafica } from "../components/finanzas/KpiFinanzas";
import { EntradasSalidas } from "../components/finanzas/GraficasFinanzas";
import finStyles from "../components/finanzas/finanzas.module.scss";
import { monto } from "../utils/formato";
import { Button } from "../components/ui";
import { descargarFlujoEfectivo, getFlujoEfectivo } from "../api/flujoEfectivo";
import { useToast } from "../coomponents/Toast";
import Ayuda from "../components/ayuda/Ayuda";
import Spinner from "../coomponents/Spinner";
import styles from "./cuentas.module.scss";

const MONEDAS = ["PEN", "USD"];
const ETIQUETA_MONEDA = { PEN: "Soles (PEN)", USD: "Dólares (USD)" };

const hoy = () => new Date().toLocaleDateString("en-CA");
const fechaCorta = (iso) => (iso ? iso.split("-").reverse().join("/") : "—");
const finDeMes = (mes) => {
  const [a, m] = mes.split("-").map(Number);
  const ultimo = new Date(a, m, 0).toLocaleDateString("en-CA");
  return ultimo > hoy() ? hoy() : ultimo;
};
const restarMeses = (mes, n) => {
  const [a, m] = mes.split("-").map(Number);
  const d = new Date(a, m - 1 - n, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};
const num = (v) => (v ? Number(v).toLocaleString("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "—");
// Saldos: null = en blanco (cuenta sin saldo inicial a esa fecha); 0 se muestra como 0.00.
const saldo = (v) => (v === null || v === undefined ? "" : Number(v).toLocaleString("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
const pct = (v) => `${Number(v || 0).toFixed(1)} %`;
// Tabla de un bloque (entradas, salidas o líneas): una columna por mes, total y %.
// Las filas con detalle (cliente o proveedor) se despliegan con un clic.
function TablaFlujo({ datos, meses, titulo, color, conDetalle = true }) {
  const [abiertas, setAbiertas] = useState(() => new Set());
  const alternar = (clave) => setAbiertas((s) => {
    const n = new Set(s);
    if (n.has(clave)) n.delete(clave);
    else n.add(clave);
    return n;
  });

  return (
    <div className={styles.tablaWrap}>
      <table className={styles.tc}>
        <thead>
          <tr>
            <th className={styles.tcPrimera} style={{ color }}>{titulo}</th>
            {meses.map((m) => <th key={m.clave} className={styles.tcNum}>{m.etiqueta}</th>)}
            <th className={styles.tcNum}>Total</th>
            <th className={styles.tcNum}>%</th>
          </tr>
        </thead>
        <tbody>
          {datos.filas.length === 0 && (
            <tr><td colSpan={meses.length + 3} className={styles.tcVacio}>Sin movimientos en el periodo</td></tr>
          )}
          {datos.filas.map((f) => {
            const desplegable = conDetalle && f.detalle?.length > 0;
            const abierta = abiertas.has(f.clave);
            return (
              <Fragment key={f.clave}>
                <tr>
                  <td className={styles.tcPrimera}>
                    {desplegable ? (
                      <button type="button" onClick={() => alternar(f.clave)} aria-expanded={abierta} className={styles.tcToggle}>
                        {abierta ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                        {f.nombre}
                      </button>
                    ) : <strong>{f.nombre}</strong>}
                  </td>
                  {meses.map((m) => <td key={m.clave} className={styles.tcNum}>{num(f.meses[m.clave])}</td>)}
                  <td className={`${styles.tcNum} ${styles.tcTotalCol}`}>{num(f.total)}</td>
                  <td className={styles.tcNum}>{pct(f.porcentaje)}</td>
                </tr>
                {abierta && f.detalle.map((d) => (
                  <tr key={`${f.clave}-${d.nombre}`} className={styles.tcDetalle}>
                    <td className={styles.tcPrimera}>{d.nombre}</td>
                    {meses.map((m) => <td key={m.clave} className={styles.tcNum}>{num(d.meses[m.clave])}</td>)}
                    <td className={styles.tcNum}>{num(d.total)}</td>
                    <td className={`${styles.tcNum} ${styles.tcPct}`}>{pct(f.total ? (d.total / f.total) * 100 : 0)}</td>
                  </tr>
                ))}
              </Fragment>
            );
          })}
          <tr className={styles.tcTotal}>
            <td className={styles.tcPrimera}>Total {titulo.toLowerCase()}</td>
            {meses.map((m) => <td key={m.clave} className={styles.tcNum}>{num(datos.totales.meses[m.clave])}</td>)}
            <td className={styles.tcNum}>{num(datos.totales.total)}</td>
            <td className={styles.tcNum}>{datos.totales.total ? "100 %" : ""}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

// Tarjetas KPI y gráfica de entradas y salidas de una moneda.
function KpisFlujo({ moneda, b, meses }) {
  const ultimo = meses[meses.length - 1]?.clave;
  const serie = meses.map((m) => ({
    mes: m.etiqueta,
    entradas: b.entradas.totales.meses[m.clave] || 0,
    salidas: b.salidas.totales.meses[m.clave] || 0,
  }));
  const dinero = (v) => monto(v, moneda);
  return (
    <>
      <div className={finStyles.kpis}>
        <KpiFinanzas label="Entradas" valor={dinero(b.entradas.totales.total)} icono={<TrendingUp size={16} />} />
        <KpiFinanzas label="Salidas" valor={dinero(b.salidas.totales.total)} icono={<TrendingDown size={16} />} />
        <KpiFinanzas destacada label="Flujo neto del periodo" ayuda="flujoNeto" valor={dinero(b.neto.total)} icono={<ArrowLeftRight size={16} />} />
        <KpiFinanzas label="Saldo final acumulado" ayuda="saldoFinalFlujo" valor={ultimo && b.saldoFinal[ultimo] != null ? dinero(b.saldoFinal[ultimo]) : "—"} icono={<Wallet size={16} />} />
      </div>
      <div className={styles.bloque}>
        <TarjetaGrafica titulo="Entradas y salidas por mes" sub={moneda === "USD" ? "Dólares" : "Soles"}>
          <EntradasSalidas data={serie} moneda={moneda} />
        </TarjetaGrafica>
      </div>
    </>
  );
}

// Resumen de una moneda, con la forma de la captura de referencia:
// saldo inicial del mes arriba, luego entradas, salidas, flujo neto y saldo final acumulado.
function ResumenMoneda({ moneda, datos, meses }) {
  const fila = ({ etiqueta, valores, total, negrita = false, linea = false, color }) => (
    <tr className={`${linea ? styles.tcLinea : ""} ${negrita ? styles.tcNegrita : ""}`}>
      <td className={styles.tcPrimera} style={color ? { color } : undefined}>{etiqueta}</td>
      {meses.map((m) => {
        const v = valores[m.clave];
        return (
          <td key={m.clave} className={`${styles.tcNum} ${v < 0 ? styles.tcNegativo : ""}`} style={v >= 0 || v == null ? (color ? { color } : undefined) : undefined}>
            {saldo(v)}
          </td>
        );
      })}
      <td className={`${styles.tcNum} ${styles.tcTotalCol}`}>{total === null || total === undefined ? "" : saldo(total)}</td>
    </tr>
  );

  const primerMes = meses[0]?.clave;
  const ultimoMes = meses[meses.length - 1]?.clave;

  return (
    <div className={styles.tablaWrap}>
      <table className={styles.tc}>
        <thead>
          <tr>
            <th className={styles.tcPrimera}>{ETIQUETA_MONEDA[moneda]}</th>
            {meses.map((m) => <th key={m.clave} className={styles.tcNum}>{m.etiqueta}</th>)}
            <th className={styles.tcNum}>Periodo</th>
          </tr>
        </thead>
        <tbody>
          {fila({ etiqueta: "Saldo inicial del mes", valores: datos.saldoInicial, total: primerMes ? datos.saldoInicial[primerMes] : null })}
          {fila({ etiqueta: "Entradas", valores: datos.entradas.totales.meses, total: datos.entradas.totales.total, color: "var(--color-success)" })}
          {fila({ etiqueta: "Salidas", valores: datos.salidas.totales.meses, total: datos.salidas.totales.total, color: "var(--color-danger)" })}
          {fila({ etiqueta: "Flujo neto del mes", valores: datos.neto.meses, total: datos.neto.total, negrita: true, linea: true })}
          {fila({ etiqueta: "Saldo final acumulado", valores: datos.saldoFinal, total: ultimoMes ? datos.saldoFinal[ultimoMes] : null, negrita: true })}
        </tbody>
      </table>
    </div>
  );
}

// Estado de Flujo de Efectivo: dinero que entró y salió por mes (por la fecha
// del cobro o pago), en soles y en dólares por separado, con saldo inicial y
// acumulado de cada moneda (desde el saldo de Caja y Bancos).
export default function FlujoEfectivo() {
  const mesActual = hoy().slice(0, 7);
  const [modo, setModo] = useState("ANIO");
  const [rango, setRango] = useState({ desde: `${mesActual.slice(0, 4)}-01`, hasta: mesActual });
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState(null);
  const [descargando, setDescargando] = useState(null);
  const { show: showToast, ToastNode } = useToast();

  const periodo = modo === "ANIO" ? { desde: `${mesActual.slice(0, 4)}-01-01`, hasta: hoy() }
    : modo === "DOCE" ? { desde: `${restarMeses(mesActual, 11)}-01`, hasta: hoy() }
    : { desde: `${rango.desde}-01`, hasta: finDeMes(rango.hasta) };

  useEffect(() => {
    if (!periodo.desde || !periodo.hasta || periodo.desde > periodo.hasta) return;
    setDatos(null);
    setError(null);
    getFlujoEfectivo(periodo)
      .then(setDatos)
      .catch((err) => setError(err.response?.data?.message || "No se pudo calcular el flujo de efectivo"));
  }, [periodo.desde, periodo.hasta]); // eslint-disable-line react-hooks/exhaustive-deps

  const descargar = async (formato) => {
    setDescargando(formato);
    try {
      await descargarFlujoEfectivo(periodo, formato);
    } catch {
      showToast(`No se pudo generar el ${formato === "pdf" ? "PDF" : "Excel"}`);
    } finally {
      setDescargando(null);
    }
  };

  const meses = datos?.meses || [];

  return (
    <>
      {ToastNode}
      <div className={styles.container}>
        <div className={styles.header}>
          <div>
            <h2 className={styles.heading}>Flujo de Efectivo<Ayuda pantalla="flujo-efectivo" /></h2>
            <p className={styles.subtitle}>
              Dinero que entró y salió, por la fecha del cobro o pago · del {fechaCorta(periodo.desde)} al {fechaCorta(periodo.hasta)} · soles y dólares por separado
            </p>
          </div>
          <div className={styles.acciones}>
            <Button variant="secondary" icon={FileSpreadsheet} loading={descargando === "xlsx"} disabled={!datos} onClick={() => descargar("xlsx")}>Excel</Button>
            <Button variant="secondary" icon={FileText} loading={descargando === "pdf"} disabled={!datos} onClick={() => descargar("pdf")}>PDF</Button>
          </div>
        </div>

        <div className={styles.barraFiltros}>
          <button type="button" className={`${styles.tab} ${modo === "ANIO" ? styles.tabActivo : ""}`} onClick={() => setModo("ANIO")}>Este año</button>
          <button type="button" className={`${styles.tab} ${modo === "DOCE" ? styles.tabActivo : ""}`} onClick={() => setModo("DOCE")}>Últimos 12 meses</button>
          <button type="button" className={`${styles.tab} ${modo === "RANGO" ? styles.tabActivo : ""}`} onClick={() => setModo("RANGO")}>Elegir meses</button>
          {modo === "RANGO" && (
            <>
              <input type="month" className={`${styles.buscar} ${styles.campoFiltro}`} aria-label="Desde el mes" title="Desde"
                value={rango.desde} max={rango.hasta || mesActual} onChange={(e) => e.target.value && setRango((r) => ({ ...r, desde: e.target.value }))} />
              <input type="month" className={`${styles.buscar} ${styles.campoFiltro}`} aria-label="Hasta el mes" title="Hasta"
                value={rango.hasta} min={rango.desde} max={mesActual} onChange={(e) => e.target.value && setRango((r) => ({ ...r, hasta: e.target.value }))} />
              <span className={styles.sub}>Hasta 24 meses</span>
            </>
          )}
        </div>

        {error ? <p className={styles.error}>{error}</p> : !datos ? (
          <div className={styles.cargando}><Spinner size={18} /> Calculando el flujo...</div>
        ) : (
          <>
            {MONEDAS.map((mon) => {
              const b = datos.monedas?.[mon];
              if (!b) return null;
              return (
                <section key={mon} className={styles.bloqueAmplio}>
                  {b.cuentas === 0 && (
                    <p className={`${styles.sub} ${styles.notaMon}`}>
                      No hay cuentas en {mon === "USD" ? "dólares" : "soles"} en Caja y Bancos: el saldo inicial y el acumulado no se pueden calcular.
                    </p>
                  )}
                  <KpisFlujo moneda={mon} b={b} meses={meses} />
                  <ResumenMoneda moneda={mon} datos={b} meses={meses} />
                  <TablaFlujo datos={b.entradas} meses={meses} titulo="Entradas" color="var(--color-success)" />
                  <TablaFlujo datos={b.salidas} meses={meses} titulo="Salidas" color="var(--color-danger)" />
                  <TablaFlujo datos={b.salidasPorLinea} meses={meses} titulo="Salidas por línea de negocio" color="var(--color-text1)" conDetalle={false} />
                </section>
              );
            })}

            <p className={`${styles.sub} ${styles.notaFlujo}`}>
              Clic en una fila para ver el detalle por cliente o proveedor. Cada moneda usa el monto de la cuenta donde entró o salió el dinero.
              Saldo inicial del mes = saldo de las cuentas de esa moneda al 1 de ese mes; en blanco si alguna cuenta aún no tiene saldo inicial a esa fecha.
              {datos.retencionesExcluidas > 0 && ` No incluye retenciones de clientes (S/ ${num(datos.retencionesExcluidas)}): no son dinero que entra.`}
            </p>
            <p className={`${styles.sub} ${styles.notaFlujo2}`}>
              Excel y PDF siguen mostrando el consolidado en soles.
            </p>
          </>
        )}
      </div>
    </>
  );
}
