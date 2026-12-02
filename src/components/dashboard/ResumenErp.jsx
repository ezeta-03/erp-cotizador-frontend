import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Wallet, HandCoins, Receipt, AlertTriangle, Landmark, FileText, Package } from "lucide-react";
import useAuth from "../../auth/useAuth";
import { getDashboardErp } from "../../api/dashboardErp";
import { soles } from "../../utils/formato";
import Spinner from "../../coomponents/Spinner";
import { KpiFinanzas, TarjetaGrafica } from "../finanzas/KpiFinanzas";
import styles from "./ResumenErp.module.scss";

const NOMBRE_LINEA = { OUTDOOR: "Outdoor", BTL: "BTL", NETWISE: "Netwise" };
const ETIQUETA_ESTADO = {
  PENDIENTE: "Pendiente", APROBADA: "Aprobada", FACTURADA: "Facturada", RECHAZADA: "Rechazada",
  RENEGOCIACION: "Renegociación", PLANIFICACION: "Planificación", EN_CURSO: "En curso", PAUSADO: "Pausado",
  COMPLETADO: "Completado", CANCELADO: "Cancelado", RECIBIDA: "Recibida", BORRADOR: "Borrador", ENVIADA: "Enviada",
};

// Mes en curso como aaaa-mm, y su primer y último día (sin pasar de hoy).
const hoyIso = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Lima" });
const mesActual = () => hoyIso().slice(0, 7);
const rangoDeMes = (mes) => {
  const [a, m] = mes.split("-").map(Number);
  const ultimoDia = new Date(a, m, 0).getDate();
  const ultimo = `${mes}-${String(ultimoDia).padStart(2, "0")}`;
  return { desde: `${mes}-01`, hasta: ultimo > hoyIso() ? hoyIso() : ultimo };
};
const montoPorMoneda = (montos) => Object.entries(montos || {}).map(([m, v]) => (m === "USD" ? `US$ ${Number(v).toFixed(2)}` : soles(v))).join(" · ") || "Sin montos";

// Resumen general del ERP: muestra las áreas que el rol puede ver, con enlaces a cada módulo.
export default function ResumenErp() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const role = (user?.role || "").toLowerCase();
  const [mes, setMes] = useState(mesActual());
  const rango = useMemo(() => rangoDeMes(mes), [mes]);
  const clave = `${rango.desde}|${rango.hasta}`;
  // Resultado de la última consulta, con la clave del periodo al que corresponde.
  const [res, setRes] = useState(null);

  useEffect(() => {
    let vivo = true;
    getDashboardErp(rango)
      .then((d) => { if (vivo) setRes({ clave, datos: d, error: null }); })
      .catch((err) => { if (vivo) setRes({ clave, datos: null, error: err.response?.data?.message || "No se pudo cargar el resumen" }); });
    return () => { vivo = false; };
  }, [rango, clave]);

  const actual = res?.clave === clave ? res : null;
  const datos = actual?.datos ?? null;
  const error = actual?.error ?? null;

  const ir = (ruta) => navigate(`/erp/${role}/${ruta}`);

  return (
    <section className={styles.wrap}>
      <div className={styles.cabecera}>
        <div>
          <h2 className={styles.titulo}>Resumen general</h2>
          <p className={styles.sub}>Cada área del ERP según tu rol</p>
        </div>
        <input type="month" className={styles.mes} value={mes} max={mesActual()} aria-label="Mes del resumen"
          onChange={(e) => e.target.value && setMes(e.target.value)} />
      </div>

      {error && <p className={styles.error}>{error}</p>}
      {!datos && !error && <div className={styles.cargando}><Spinner size={18} /> Cargando resumen…</div>}

      {datos && (
        <>
          {datos.ventas && (
            <TarjetaGrafica titulo="Ventas" sub={`Del ${datos.periodo.desde} al ${datos.periodo.hasta}`}>
              <div className={styles.kpis}>
                <KpiFinanzas label="Cotizaciones" valor={datos.ventas.cotizaciones} icono={<FileText size={16} />} />
                <KpiFinanzas label="Cotizado" valor={soles(datos.ventas.cotizado)} icono={<Receipt size={16} />} />
                <KpiFinanzas destacada label="Aprobado" valor={soles(datos.ventas.aprobado)} icono={<HandCoins size={16} />} />
                <KpiFinanzas label="Facturado neto" valor={soles(datos.ventas.facturado)} icono={<Wallet size={16} />} />
              </div>
              <button type="button" className={styles.enlace} onClick={() => ir("ventas/historial")}>Ver historial <ArrowRight size={14} /></button>
            </TarjetaGrafica>
          )}

          {datos.lineas && (
            <TarjetaGrafica titulo="Líneas de negocio" sub="Cotizado, aprobado y facturado del periodo">
              <div className={styles.lineas}>
                {datos.lineas.map((l) => (
                  <button key={l.linea} type="button" className={styles.linea} onClick={() => ir(l.linea.toLowerCase())}>
                    <strong>{NOMBRE_LINEA[l.linea] || l.linea}</strong>
                    <span>{l.cotizaciones} {l.cotizaciones === 1 ? "cotización" : "cotizaciones"}</span>
                    <span>Cotizado {soles(l.cotizado)}</span>
                    <span>Aprobado {soles(l.aprobado)}</span>
                    <span>Facturado {soles(l.facturado)}</span>
                  </button>
                ))}
              </div>
            </TarjetaGrafica>
          )}

          {datos.finanzas && (
            <TarjetaGrafica titulo="Finanzas" sub="Caja y saldos al día; flujo del periodo">
              <div className={styles.kpis}>
                <KpiFinanzas label="Caja en soles" valor={soles(datos.finanzas.caja.PEN)} nota={datos.finanzas.caja.USD ? `US$ ${datos.finanzas.caja.USD.toFixed(2)} en dólares` : undefined} icono={<Wallet size={16} />} />
                <KpiFinanzas label="Por cobrar" valor={soles(datos.finanzas.porCobrar)} icono={<HandCoins size={16} />} />
                <KpiFinanzas label="Por pagar" valor={soles(datos.finanzas.porPagar)} icono={<Receipt size={16} />} />
                <KpiFinanzas destacada label="Flujo neto del periodo" valor={soles(datos.finanzas.flujoNeto)} nota={`Entró ${soles(datos.finanzas.flujoEntradas)} · salió ${soles(datos.finanzas.flujoSalidas)}`} icono={<Landmark size={16} />} />
                <KpiFinanzas label="Detracciones por depositar" valor={soles(datos.finanzas.detraccionesPorDepositar)} nota={`${datos.finanzas.detraccionesVencidas} vencida(s)`} icono={<Landmark size={16} />} />
              </div>
              <button type="button" className={styles.enlace} onClick={() => ir("finanzas")}>Ir a Finanzas <ArrowRight size={14} /></button>
            </TarjetaGrafica>
          )}

          {datos.operaciones && (
            <TarjetaGrafica titulo="Operaciones" sub="Estado actual de almacén, compras y proyectos">
              <div className={styles.operaciones}>
                <div>
                  <strong>Solicitudes de almacén</strong>
                  {datos.operaciones.solicitudesAlmacen.map((g) => <span key={g.estado}>{ETIQUETA_ESTADO[g.estado] || g.estado}: {g.cantidad}</span>)}
                  <button type="button" className={styles.enlace} onClick={() => ir("almacen")}>Almacén <ArrowRight size={14} /></button>
                </div>
                <div>
                  <strong>Órdenes de compra</strong>
                  {datos.operaciones.ordenesCompra.map((g) => <span key={g.estado}>{ETIQUETA_ESTADO[g.estado] || g.estado}: {g.cantidad}</span>)}
                  <button type="button" className={styles.enlace} onClick={() => ir("compras")}>Compras <ArrowRight size={14} /></button>
                </div>
                <div>
                  <strong>Proyectos</strong>
                  {datos.operaciones.proyectos.map((g) => <span key={g.estado}>{ETIQUETA_ESTADO[g.estado] || g.estado}: {g.cantidad}</span>)}
                  <button type="button" className={styles.enlace} onClick={() => ir("proyectos")}>Proyectos <ArrowRight size={14} /></button>
                </div>
              </div>
            </TarjetaGrafica>
          )}

          {datos.alertas && (
            <TarjetaGrafica titulo="Alertas" sub="Lo que requiere atención">
              <div className={styles.alertas}>
                {datos.alertas.cobrosVencidos && (
                  <div className={datos.alertas.cobrosVencidos.cantidad ? styles.alertaRoja : styles.alertaOk}>
                    <AlertTriangle size={16} />
                    <span>{datos.alertas.cobrosVencidos.cantidad} cobro(s) vencido(s): {montoPorMoneda(datos.alertas.cobrosVencidos.montos)}</span>
                    <button type="button" className={styles.enlace} onClick={() => ir("cuentas-por-cobrar")}>Ver <ArrowRight size={14} /></button>
                  </div>
                )}
                {datos.alertas.pagosVencidos !== undefined && (
                  <div className={datos.alertas.pagosVencidos ? styles.alertaRoja : styles.alertaOk}>
                    <AlertTriangle size={16} />
                    <span>{datos.alertas.pagosVencidos} pago(s) vencido(s) a proveedores</span>
                    <button type="button" className={styles.enlace} onClick={() => ir("cuentas-por-pagar")}>Ver <ArrowRight size={14} /></button>
                  </div>
                )}
                {datos.alertas.solicitudesMargenPendientes !== undefined && (
                  <div className={datos.alertas.solicitudesMargenPendientes ? styles.alertaAviso : styles.alertaOk}>
                    <Package size={16} />
                    <span>{datos.alertas.solicitudesMargenPendientes} solicitud(es) de margen pendiente(s)</span>
                  </div>
                )}
              </div>
            </TarjetaGrafica>
          )}
        </>
      )}
    </section>
  );
}
