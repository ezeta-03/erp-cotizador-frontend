import React, { useEffect, useState } from 'react';
import {
  getProgresoTodosVendedores,
  getCotizacionesPorDia,
  setMetaMensual,
  getMetaMensualLog,
} from '../api/stats';
import { Target, TrendingUp, Users, Edit2, Save, X, RefreshCw, History, ChevronDown, ChevronRight } from 'lucide-react';
import Spinner from '../coomponents/Spinner';
import SolicitudesMargenPanel from '../coomponents/SolicitudesMargenPanel';
import AlertasCobro from '../coomponents/AlertasCobro';
import AlertasDetraccion from '../coomponents/AlertasDetraccion';
import DataTable from "../components/ui/DataTable";
import { solesCompacto } from "../utils/formato";
import { CotizacionesPorDiaChart, MetaDonut, VendedoresChart } from './DashboardCharts';
import { toneColor } from './tono';
import { token } from '../styles/tokens';
import ResumenErp from '../components/dashboard/ResumenErp';
import { mesActual } from '../components/dashboard/periodo';
import d from './Dashboard.module.scss';
import styles from './AdminDashboard.module.scss';

function Kpi({ label, value, sub, icono, tono, progreso }) {
  return (
    <div className="sh-kpi">
      <div className="sh-kpi-head">
        <span className="sh-kpi-label">{label}</span>
        <span className="sh-kpi-icon">{icono}</span>
      </div>
      <span className="sh-kpi-value" style={tono ? { color: tono } : undefined}>{value}</span>
      {progreso != null && (
        <div className={`sh-progress ${d.kpiBar}`}>
          <div className="sh-progress-bar" style={{ width: `${Math.min(progreso, 100)}%`, background: tono }} />
        </div>
      )}
      {sub && <span className="sh-kpi-sub">{sub}</span>}
    </div>
  );
}

export default function AdminDashboard() {
  const [datos, setDatos] = useState(null);
  const [cotizacionesPorDia, setCotizacionesPorDia] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editandoMeta, setEditandoMeta] = useState(null);
  const [nuevoMonto, setNuevoMonto] = useState('');
  const [logVendedor, setLogVendedor] = useState(null);
  const [logEntradas, setLogEntradas] = useState([]);
  const [loadingLog, setLoadingLog] = useState(false);
  const [busquedaVend, setBusquedaVend] = useState('');
  const [mes, setMes] = useState(mesActual());
  const [recarga, setRecarga] = useState(0);
  const [equipoAbierto, setEquipoAbierto] = useState(false);

  const actualizar = () => {
    setRecarga((n) => n + 1);
    cargarDatos();
  };

  const cargarDatos = async () => {
    try {
      setLoading(true);
      const [progresosRes, cotizacionesRes] = await Promise.all([
        getProgresoTodosVendedores(),
        getCotizacionesPorDia(),
      ]);
      setDatos(progresosRes);
      setCotizacionesPorDia(cotizacionesRes);
    } catch (error) {
      console.error('Error al cargar datos:', error);
      alert('Error al cargar datos: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarDatos();
  }, []);

  const iniciarEdicion = (vendedor) => {
    setEditandoMeta(vendedor.vendedorId);
    setNuevoMonto(vendedor.meta.toString());
  };

  const cancelarEdicion = () => {
    setEditandoMeta(null);
    setNuevoMonto('');
  };

  const verHistorialMeta = async (vendedor) => {
    setLogVendedor(vendedor);
    setLoadingLog(true);
    try {
      const entradas = await getMetaMensualLog(vendedor.vendedorId);
      setLogEntradas(entradas);
    } catch {
      setLogEntradas([]);
    } finally {
      setLoadingLog(false);
    }
  };

  const guardarMeta = async (vendedorId) => {
    try {
      const monto = parseFloat(nuevoMonto);
      if (isNaN(monto) || monto < 0) {
        alert('Por favor ingresa un monto válido');
        return;
      }
      await setMetaMensual(vendedorId, monto);
      setEditandoMeta(null);
      setNuevoMonto('');
      await cargarDatos();
    } catch (error) {
      console.error('Error al guardar meta:', error);
      alert('Error al guardar la meta');
    }
  };

  const g = datos?.general;
  const vendedoresConMeta = datos ? datos.vendedores.filter((v) => v.meta > 0).length : 0;
  const tono = g ? toneColor(g.porcentaje) : undefined;

  const resumenEquipo = g
    ? `Meta ${solesCompacto(g.meta)} · Aprobado ${solesCompacto(g.avance)} · ${vendedoresConMeta} de ${datos.vendedores.length} vendedores con meta`
    : '';

  const equipo = loading ? (
    <div className={styles.cargando}><Spinner size={20} /> Cargando estadísticas...</div>
  ) : !datos ? (
    <p>No se pudieron cargar los datos.</p>
  ) : (
    <>
      <div className="sh-kpi-grid">
        <Kpi label="Meta total" value={solesCompacto(g.meta)} icono={<Target size={18} />} sub="Meta mensual del equipo" />
        <Kpi label="Aprobado total" value={solesCompacto(g.avance)} icono={<TrendingUp size={18} />} tono={token('--chart-2')} sub="Cotizaciones aprobadas en el mes" />
        <Kpi label="Progreso general" value={`${g.porcentaje.toFixed(1)}%`} icono={<Users size={18} />} tono={tono} progreso={g.porcentaje} sub={g.porcentaje >= 100 ? "Meta cumplida" : "Avance hacia la meta"} />
        <Kpi label="Vendedores con meta" value={vendedoresConMeta} icono={<Users size={18} />} sub={`de ${datos.vendedores.length} en el equipo`} />
      </div>

      <div className={d['grid-main']}>
        <section className="sh-card">
          <div className={d.cardHead}>
            <div>
              <h2 className={d.cardTitle}>Cotizaciones por día</h2>
              <p className={d.cardSub}>Enviadas frente a aprobadas en el mes</p>
            </div>
          </div>
          <CotizacionesPorDiaChart data={cotizacionesPorDia} />
        </section>

        <section className="sh-card">
          <div className={d.cardHead}>
            <div>
              <h2 className={d.cardTitle}>Meta general</h2>
              <p className={d.cardSub}>Avance del equipo frente a la meta</p>
            </div>
          </div>
          <MetaDonut meta={g.meta} avance={g.avance} titulo="de la meta" />
          <div className={styles.resumenMeta}>
            <div className={styles.resumenFila}><span>Aprobado</span><strong>{solesCompacto(g.avance)}</strong></div>
            <div className={styles.resumenFila}><span>Falta</span><strong>{solesCompacto(Math.max(g.meta - g.avance, 0))}</strong></div>
          </div>
        </section>
      </div>

      <section className="sh-card">
        <div className={d.cardHead}>
          <div>
            <h2 className={d.cardTitle}>Avance por vendedor</h2>
            <p className={d.cardSub}>Meta asignada frente a lo aprobado este mes</p>
          </div>
          <div className="sh-badge sh-badge-neutral">Meta · Aprobado</div>
        </div>
        <VendedoresChart data={datos.vendedores} />
      </section>

      <section className="sh-card">
        <div className={d.cardHead}>
          <div>
            <h2 className={d.cardTitle}>Detalle por vendedor</h2>
            <p className={d.cardSub}>Edita la meta mensual o revisa su historial</p>
          </div>
        </div>
        <DataTable
                rows={datos.vendedores}
                rowKey="vendedorId"
                search={{ value: busquedaVend, onChange: setBusquedaVend, placeholder: "Buscar vendedor…" }}
                columns={[
                  {
                    key: "vendedor", label: "Vendedor",
                    render: (vendedor) => (
                      <>
                        <div className={styles.vendedorNombre}>{vendedor.vendedor}</div>
                        <div className={styles.vendedorEmail}>{vendedor.email}</div>
                      </>
                    ),
                  },
                  {
                    key: "meta", label: "Meta", width: "150px",
                    render: (vendedor) => editandoMeta === vendedor.vendedorId ? (
                      <input
                        type="number"
                        value={nuevoMonto}
                        onChange={(e) => setNuevoMonto(e.target.value)}
                        className={styles.metaInput}
                        placeholder="Monto"
                      />
                    ) : (
                      <span className={styles.metaValor}>{solesCompacto(vendedor.meta)}</span>
                    ),
                  },
                  {
                    key: "avance", label: "Aprobado", width: "120px",
                    render: (vendedor) => <span className={styles.vendedorAvance}>{solesCompacto(vendedor.avance)}</span>,
                  },
                  {
                    key: "progreso", label: "Progreso", width: "170px",
                    render: (vendedor) => {
                      const color = vendedor.porcentaje >= 100 ? "var(--color-success)" :
                                    vendedor.porcentaje >= 70 ? "var(--color-warning)" : "var(--color-danger)";
                      return (
                        <div className={styles.progresoFila}>
                          <div className={styles.progressTrack}>
                            <div className={styles.progressFill} style={{ width: `${Math.min(vendedor.porcentaje, 100)}%`, backgroundColor: color }} />
                          </div>
                          <span className={styles.progresoPct} style={{ color }}>
                            {vendedor.porcentaje.toFixed(0)}%
                          </span>
                        </div>
                      );
                    },
                  },
                  {
                    key: "acciones", label: "Acciones", width: "170px",
                    render: (vendedor) => editandoMeta === vendedor.vendedorId ? (
                      <div className={styles.accionesFila}>
                        <button onClick={() => guardarMeta(vendedor.vendedorId)} className={styles.btnTableSave}>
                          <Save size={13} />
                        </button>
                        <button onClick={cancelarEdicion} className={styles.btnTableCancel}>
                          <X size={13} />
                        </button>
                      </div>
                    ) : (
                      <div className={styles.accionesFila}>
                        <button onClick={() => iniciarEdicion(vendedor)} className={styles.btnTableEdit}>
                          <Edit2 size={13} /> Meta
                        </button>
                        <button onClick={() => verHistorialMeta(vendedor)} className={styles.btnTableHistory} title="Ver historial de cambios">
                          <History size={13} />
                        </button>
                      </div>
                    ),
                  },
                ]}
              />
      </section>

      <div className={d['grid-third']}>
        <SolicitudesMargenPanel />
        <AlertasCobro rol="admin" />
        <AlertasDetraccion rol="admin" />
      </div>
    </>
  );

  return (
    <div className="sh-page">
      <div className="sh-page-head">
        <div>
          <h1 className="sh-page-title">Dashboard administrativo</h1>
          <div className="sh-breadcrumb">Ventas, finanzas y operaciones del mes</div>
        </div>
        <div className={styles.acciones}>
          <input type="month" className={styles.mes} value={mes} max={mesActual()} aria-label="Mes del resumen"
            onChange={(e) => e.target.value && setMes(e.target.value)} />
          <button className="sh-btn" onClick={actualizar}>
            <RefreshCw size={15} /> Actualizar
          </button>
        </div>
      </div>

      <ResumenErp mes={mes} onMes={setMes} recarga={recarga} />

      <section className={styles.equipo}>
        <button type="button" className={styles.equipoBarra} aria-expanded={equipoAbierto} aria-controls="equipo-ventas"
          onClick={() => setEquipoAbierto((v) => !v)}>
          {equipoAbierto ? <ChevronDown size={16} className={styles.chevron} /> : <ChevronRight size={16} className={styles.chevron} />}
          <span className={styles.equipoTitulo}>Equipo de ventas</span>
          <span className={styles.equipoResumen}>{resumenEquipo}</span>
        </button>
        {equipoAbierto && <div id="equipo-ventas" className={styles.equipoCuerpo}>{equipo}</div>}
      </section>

            {logVendedor && (
        <div className={styles.modalFondo}>
          <div className={styles.modalCaja}>
            <div className={styles.modalCabecera}>
              <div>
                <p className={styles.modalTitulo}>
                  Historial de meta — {logVendedor.vendedor}
                </p>
                <p className={styles.modalSub}>Últimos 20 cambios</p>
              </div>
              <button
                onClick={() => setLogVendedor(null)}
                className={styles.modalCerrar}
              >
                <X size={18} />
              </button>
            </div>
            <div className={styles.modalCuerpo}>
              {loadingLog ? (
                <p className={styles.textoMuted}>Cargando...</p>
              ) : logEntradas.length === 0 ? (
                <p className={styles.textoMuted}>Sin cambios registrados aún.</p>
              ) : (
                <table className={styles.historialTabla}>
                  <thead>
                    <tr className={styles.historialCab}>
                      {["Anterior", "Nuevo", "Cambiado por", "Fecha"].map((h) => (
                        <th key={h} className={styles.historialTh}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {logEntradas.map((e) => {
                      const fmt = (v) => v != null
                        ? solesCompacto(v)
                        : "—";
                      return (
                        <tr key={e.id} className={styles.historialFila}>
                          <td className={`${styles.historialTd} ${styles.historialTdAnterior}`}>{fmt(e.montoAnterior)}</td>
                          <td className={`${styles.historialTd} ${styles.historialTdNuevo}`}>{fmt(e.montoNuevo)}</td>
                          <td className={`${styles.historialTd} ${styles.historialTdPor}`}>{e.cambiadoPor?.nombre}</td>
                          <td className={`${styles.historialTd} ${styles.historialTdFecha}`}>
                            {new Date(e.createdAt).toLocaleDateString("es-PE", { day: "2-digit", month: "short", year: "numeric" })}
                            {" · "}
                            {new Date(e.createdAt).toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" })}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
