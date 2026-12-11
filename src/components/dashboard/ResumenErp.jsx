import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { Wallet, HandCoins, Receipt, Landmark } from "lucide-react";
import useAuth from "../../auth/useAuth";
import { getDashboardErp } from "../../api/dashboardErp";
import { getFlujoEfectivo } from "../../api/flujoEfectivo";
import { soles } from "../../utils/formato";
import Spinner from "../../coomponents/Spinner";
import { KpiFinanzas } from "../finanzas/KpiFinanzas";
import { FIN, TOOLTIP_STYLE } from "../finanzas/paleta";
import { mesActual, rangoDeMes } from "./periodo";
import styles from "./ResumenErp.module.scss";

const NOMBRE_LINEA = { OUTDOOR: "Outdoor", BTL: "BTL", NETWISE: "Netwise" };
const ETIQUETA_ESTADO = {
  PENDIENTE: "pendiente", APROBADA: "aprobada", FACTURADA: "facturada", RECHAZADA: "rechazada",
  RENEGOCIACION: "en renegociación", PLANIFICACION: "en planificación", EN_CURSO: "en curso", PAUSADO: "pausado",
  COMPLETADO: "completado", CANCELADO: "cancelado", RECIBIDA: "recibida", BORRADOR: "borrador", ENVIADA: "enviada",
};
const MESES_CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

const montoPorMoneda = (montos) => Object.entries(montos || {}).map(([m, v]) => (m === "USD" ? `US$ ${Number(v).toFixed(2)}` : soles(v))).join(" · ") || "Sin montos";
const resumenEstados = (grupos = []) => {
  const g = grupos.filter((x) => x.cantidad > 0);
  return g.length ? g.map((x) => `${x.cantidad} ${ETIQUETA_ESTADO[x.estado] || x.estado.toLowerCase()}`).join(" · ") : "Sin registros";
};
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

// Tablero del ERP: alertas, cifras clave y una columna por área, según lo que el rol recibe.
// mes / onMes: periodo controlado desde fuera (el Admin pone el selector en su cabecera).
// Sin ellos, el componente lleva su propio mes y muestra su selector. recarga: número que fuerza otra consulta.
export default function ResumenErp({ mes: mesProp, onMes, recarga = 0 }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const role = (user?.role || "").toLowerCase();
  const controlado = mesProp !== undefined;
  const [mesInterno, setMesInterno] = useState(mesActual());
  const mes = controlado ? mesProp : mesInterno;
  const setMes = controlado ? onMes : setMesInterno;
  const rango = useMemo(() => rangoDeMes(mes), [mes]);
  const clave = `${rango.desde}|${rango.hasta}|${recarga}`;
  // Resultado de la última consulta, con la clave del periodo al que corresponde.
  const [res, setRes] = useState(null);
  const [serie, setSerie] = useState([]);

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
  const veFinanzas = !!datos?.finanzas;

  // El resumen no trae la serie mensual: se lee del Flujo de Efectivo (los últimos 6 meses), solo con finanzas.
  useEffect(() => {
    if (!veFinanzas) return undefined;
    let vivo = true;
    const hoy = new Date();
    getFlujoEfectivo({ desde: ymd(new Date(hoy.getFullYear(), hoy.getMonth() - 5, 1)), hasta: ymd(hoy) })
      .then((f) => {
        if (!vivo) return;
        setSerie((f.meses ?? []).map((m, i, todos) => ({
          mes: MESES_CORTOS[Number(m.clave.split("-")[1]) - 1],
          entradas: f.entradas?.totales?.meses?.[m.clave] || 0,
          salidas: f.salidas?.totales?.meses?.[m.clave] || 0,
          actual: i === todos.length - 1,
        })));
      })
      .catch(() => { if (vivo) setSerie([]); });
    return () => { vivo = false; };
  }, [veFinanzas, recarga]);

  const ir = (ruta) => navigate(`/erp/${role}/${ruta}`);

  // Alertas: solo lo que tiene algo pendiente.
  const alertas = [];
  if (datos?.alertas) {
    const a = datos.alertas;
    if (a.cobrosVencidos?.cantidad) alertas.push({ id: "cobros", rojo: true, texto: `${a.cobrosVencidos.cantidad} cobro(s) vencido(s): ${montoPorMoneda(a.cobrosVencidos.montos)}`, ruta: "cuentas-por-cobrar" });
    if (a.pagosVencidos) alertas.push({ id: "pagos", rojo: true, texto: `${a.pagosVencidos} pago(s) vencido(s) a proveedores`, ruta: "cuentas-por-pagar" });
  }
  if (datos?.finanzas?.detraccionesVencidas) alertas.push({ id: "detracciones", rojo: true, texto: `${datos.finanzas.detraccionesVencidas} detracción(es) vencida(s)`, ruta: "cuentas-por-pagar" });
  if (datos?.alertas?.solicitudesMargenPendientes) alertas.push({ id: "margen", rojo: false, texto: `${datos.alertas.solicitudesMargenPendientes} solicitud(es) de margen pendiente(s)`, ruta: null });

  const v = datos?.ventas;
  const f = datos?.finanzas;
  const o = datos?.operaciones;
  const lineas = datos?.lineas ?? [];
  const maxLinea = Math.max(0, ...lineas.map((l) => l.aprobado || 0));
  const vencidoCobro = datos?.alertas?.cobrosVencidos?.cantidad ? datos.alertas.cobrosVencidos : null;
  const columnas = [v || lineas.length ? "ventas" : null, f ? "finanzas" : null, o ? "operaciones" : null].filter(Boolean);

  return (
    <section className={styles.wrap}>
      {!controlado && (
        <div className={styles.cabecera}>
          <div>
            <h2 className={styles.titulo}>Resumen general</h2>
            <p className={styles.sub}>Cada área del ERP según tu rol</p>
          </div>
          <input type="month" className={styles.mes} value={mes} max={mesActual()} aria-label="Mes del resumen"
            onChange={(e) => e.target.value && setMes(e.target.value)} />
        </div>
      )}

      {error && <p className={styles.error}>{error}</p>}
      {!datos && !error && <div className={styles.cargando}><Spinner size={18} /> Cargando resumen…</div>}

      {datos && (
        <>
          {alertas.length > 0 && (
            <div className={styles.alertas} role="list">
              {alertas.map((a) => (
                <span key={a.id} role="listitem" className={a.rojo ? styles.alertaRoja : styles.alertaAviso}>
                  {a.texto}
                  {a.ruta && <button type="button" className={styles.enlace} onClick={() => ir(a.ruta)}>Ver →</button>}
                </span>
              ))}
            </div>
          )}

          {(v || f) && (
            <div className={styles.kpis}>
              {v && <KpiFinanzas label="Facturado neto" valor={soles(v.facturado)} nota="Del periodo" icono={<Receipt size={16} />} />}
              {f && (
                <KpiFinanzas label="Por cobrar" valor={soles(f.porCobrar)} icono={<HandCoins size={16} />}
                  nota={vencidoCobro ? <span className={styles.vencido}>{montoPorMoneda(vencidoCobro.montos)} vencido</span> : "Sin vencidos"} />
              )}
              {f && <KpiFinanzas label="Por pagar" valor={soles(f.porPagar)} icono={<Wallet size={16} />} />}
              {f && (
                <KpiFinanzas destacada label="Flujo neto del mes" valor={soles(f.flujoNeto)} icono={<Landmark size={16} />}
                  nota={`entró ${soles(f.flujoEntradas)} · salió ${soles(f.flujoSalidas)}`} />
              )}
            </div>
          )}

          {columnas.length > 0 && (
            <div className={styles.columnas} style={{ "--cols": columnas.length }}>
              {columnas.includes("ventas") && (
                <section className={`sh-card ${styles.area}`}>
                  <h2 className={styles.areaTitulo}>Ventas</h2>
                  {v && (
                    <dl className={styles.filas}>
                      <div><dt>Cotizaciones</dt><dd>{v.cotizaciones}</dd></div>
                      <div><dt>Cotizado</dt><dd>{soles(v.cotizado)}</dd></div>
                      <div><dt>Aprobado</dt><dd>{soles(v.aprobado)}</dd></div>
                    </dl>
                  )}
                  {lineas.length > 0 && (
                    <div className={styles.barras}>
                      <p className={styles.subtitulo}>Por línea (aprobado)</p>
                      {lineas.map((l) => {
                        const principal = maxLinea > 0 && l.aprobado === maxLinea;
                        return (
                          <button key={l.linea} type="button" className={styles.barra} onClick={() => ir(l.linea.toLowerCase())}>
                            <span className={styles.barraNombre}>{NOMBRE_LINEA[l.linea] || l.linea}</span>
                            <span className={styles.barraPista}>
                              <span className={`${styles.barraRelleno} ${principal ? styles.barraAcento : ""}`}
                                style={{ width: maxLinea > 0 ? `${((l.aprobado || 0) / maxLinea) * 100}%` : 0 }} />
                            </span>
                            <span className={styles.barraValor}>{soles(l.aprobado)}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                  {v && <button type="button" className={styles.enlace} onClick={() => ir("ventas/historial")}>Historial →</button>}
                </section>
              )}

              {columnas.includes("finanzas") && (
                <section className={`sh-card ${styles.area}`}>
                  <h2 className={styles.areaTitulo}>Finanzas</h2>
                  <dl className={styles.filas}>
                    <div>
                      <dt>Caja y bancos</dt>
                      <dd>{soles(f.caja.PEN || 0)}{f.caja.USD ? <span className={styles.usd}>US$ {Number(f.caja.USD).toFixed(2)}</span> : null}</dd>
                    </div>
                    <div><dt>Detracciones por depositar</dt><dd>{soles(f.detraccionesPorDepositar)}</dd></div>
                  </dl>
                  {serie.length > 0 && (
                    <div className={styles.mini}>
                      <p className={styles.subtitulo}>Entradas y salidas, 6 meses</p>
                      <ResponsiveContainer width="100%" height={60}>
                        <BarChart data={serie} margin={{ top: 2, right: 0, left: 0, bottom: 0 }} barGap={1}>
                          <Tooltip formatter={(val, nombre) => [soles(val), nombre === "entradas" ? "Entradas" : "Salidas"]} labelFormatter={(_, p) => p?.[0]?.payload?.mes ?? ""}
                            contentStyle={TOOLTIP_STYLE} isAnimationActive={false} cursor={{ fill: FIN.cursor }} />
                          <Bar dataKey="entradas" radius={[2, 2, 0, 0]} isAnimationActive={false}>
                            {serie.map((s) => <Cell key={s.mes} fill={s.actual ? FIN.acento : FIN.grisOscuro} />)}
                          </Bar>
                          <Bar dataKey="salidas" radius={[2, 2, 0, 0]} isAnimationActive={false}>
                            {serie.map((s) => <Cell key={s.mes} fill={s.actual ? "color-mix(in srgb, var(--chart-1) 45%, white)" : FIN.gris} />)}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                  <button type="button" className={styles.enlace} onClick={() => ir("finanzas")}>Finanzas →</button>
                </section>
              )}

              {columnas.includes("operaciones") && (
                <section className={`sh-card ${styles.area}`}>
                  <h2 className={styles.areaTitulo}>Operaciones</h2>
                  <div className={styles.operaciones}>
                    {[
                      ["Solicitudes de almacén", o.solicitudesAlmacen, "almacen"],
                      ["Órdenes de compra", o.ordenesCompra, "compras"],
                      ["Proyectos", o.proyectos, "proyectos"],
                    ].map(([nombre, grupos, ruta]) => (
                      <button key={ruta} type="button" className={styles.operacion} onClick={() => ir(ruta)}>
                        <span className={styles.operacionNombre}>{nombre} →</span>
                        <span className={styles.operacionEstados}>{resumenEstados(grupos)}</span>
                      </button>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}

          {alertas.length === 0 && datos.alertas && <p className={styles.sinPendientes}>Sin pendientes</p>}
        </>
      )}
    </section>
  );
}
