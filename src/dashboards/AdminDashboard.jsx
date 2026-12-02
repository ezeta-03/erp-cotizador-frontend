import React, { useEffect, useState } from 'react';
import {
  getProgresoTodosVendedores,
  getCotizacionesPorDia,
  setMetaMensual,
  getMetaMensualLog,
} from '../api/stats';
import { Target, TrendingUp, Users, Edit2, Save, X, RefreshCw, History } from 'lucide-react';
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
import d from './Dashboard.module.scss';
import styles from './AdminDashboard.module.scss';

function Kpi({ label, value, sub, icono, tono, progreso }) {
  return (
    <div className="sh-kpi">
      <div className={d.kpiHead}>
        <span className="sh-kpi-label">{label}</span>
        <span className={d.kpiIcon}>{icono}</span>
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

  if (loading) {
    return (
      <div className="sh-page" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.75rem", minHeight: "40vh", color: "var(--color-text2)" }}>
        <Spinner size={24} /> Cargando estadísticas...
      </div>
    );
  }

  if (!datos) {
    return (
      <div className="sh-page">
        <p>No se pudieron cargar los datos.</p>
      </div>
    );
  }

  const g = datos.general;
  const tono = toneColor(g.porcentaje);
  const vendedoresConMeta = datos.vendedores.filter((v) => v.meta > 0).length;

  return (
    <div className="sh-page">
      <div className="sh-page-head">
        <div>
          <h1 className="sh-page-title">Dashboard administrativo</h1>
          <div className="sh-breadcrumb">Monitorea el desempeño del equipo de ventas</div>
        </div>
        <button className="sh-btn" onClick={cargarDatos}>
          <RefreshCw size={15} /> Actualizar
        </button>
      </div>

      <ResumenErp />

      <div className="sh-kpi-grid">
        <Kpi label="Meta total" value={solesCompacto(g.meta)} icono={<Target size={18} />} sub="Meta mensual del equipo" />
        <Kpi label="Aprobado total" value={solesCompacto(g.avance)} icono={<TrendingUp size={18} />} tono={token('--chart-2') || undefined} sub="Cotizaciones aprobadas en el mes" />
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
          <div className={d.stack} style={{ marginTop: '0.75rem', gap: '0.4rem', fontSize: 'var(--text-sm)', color: 'var(--color-text2)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Aprobado</span><strong>{solesCompacto(g.avance)}</strong></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Falta</span><strong>{solesCompacto(Math.max(g.meta - g.avance, 0))}</strong></div>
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
                      <span style={{ fontWeight: 500 }}>{solesCompacto(vendedor.meta)}</span>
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
                        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                          <div className={styles.progressTrack}>
                            <div style={{ width: `${Math.min(vendedor.porcentaje, 100)}%`, height: "100%", backgroundColor: color, transition: "width 0.3s" }} />
                          </div>
                          <span style={{ fontSize: "var(--text-xs)", fontWeight: 700, minWidth: "35px", color }}>
                            {vendedor.porcentaje.toFixed(0)}%
                          </span>
                        </div>
                      );
                    },
                  },
                  {
                    key: "acciones", label: "Acciones", width: "170px",
                    render: (vendedor) => editandoMeta === vendedor.vendedorId ? (
                      <div style={{ display: "flex", gap: "0.4rem" }}>
                        <button onClick={() => guardarMeta(vendedor.vendedorId)} className={styles.btnTableSave}>
                          <Save size={13} />
                        </button>
                        <button onClick={cancelarEdicion} className={styles.btnTableCancel}>
                          <X size={13} />
                        </button>
                      </div>
                    ) : (
                      <div style={{ display: "flex", gap: "0.4rem" }}>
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

            {logVendedor && (
        <div style={{
          position: "fixed", inset: 0, background: "rgba(15,23,42,0.5)",
          backdropFilter: "blur(3px)", zIndex: 1200,
          display: "flex", alignItems: "center", justifyContent: "center", padding: "1.5rem",
        }}>
          <div style={{
            background: "var(--color-surface)", borderRadius: "12px", width: "100%", maxWidth: "480px",
            boxShadow: "var(--shadow-modal)", overflow: "hidden",
          }}>
            <div style={{
              display: "flex", justifyContent: "space-between", alignItems: "center",
              padding: "1rem 1.25rem", borderBottom: "1px solid var(--color-border)",
            }}>
              <div>
                <p style={{ margin: 0, fontWeight: 700, fontSize: "var(--text-md)", color: "var(--color-text1)" }}>
                  Historial de meta — {logVendedor.vendedor}
                </p>
                <p style={{ margin: 0, fontSize: "var(--text-xs)", color: "var(--color-text2)" }}>Últimos 20 cambios</p>
              </div>
              <button
                onClick={() => setLogVendedor(null)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "var(--color-text2)" }}
              >
                <X size={18} />
              </button>
            </div>
            <div style={{ padding: "1rem 1.25rem", maxHeight: "400px", overflowY: "auto" }}>
              {loadingLog ? (
                <p style={{ color: "var(--color-text3)", fontSize: "var(--text-base)" }}>Cargando...</p>
              ) : logEntradas.length === 0 ? (
                <p style={{ color: "var(--color-text3)", fontSize: "var(--text-base)" }}>Sin cambios registrados aún.</p>
              ) : (
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "var(--text-sm)" }}>
                  <thead>
                    <tr style={{ background: "var(--color-surface2)" }}>
                      {["Anterior", "Nuevo", "Cambiado por", "Fecha"].map((h) => (
                        <th key={h} style={{
                          padding: "0.4rem 0.6rem", textAlign: "left", fontWeight: 600,
                          fontSize: "var(--text-xs)", color: "var(--color-text2)", textTransform: "uppercase",
                          letterSpacing: "0.04em", borderBottom: "1px solid var(--color-border)",
                        }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {logEntradas.map((e) => {
                      const fmt = (v) => v != null
                        ? solesCompacto(v)
                        : "—";
                      return (
                        <tr key={e.id} style={{ borderBottom: "1px solid var(--color-border2)" }}>
                          <td style={{ padding: "0.5rem 0.6rem", color: "var(--color-text2)" }}>{fmt(e.montoAnterior)}</td>
                          <td style={{ padding: "0.5rem 0.6rem", fontWeight: 600, color: "var(--color-text1)" }}>{fmt(e.montoNuevo)}</td>
                          <td style={{ padding: "0.5rem 0.6rem", color: "var(--color-text1)" }}>{e.cambiadoPor?.nombre}</td>
                          <td style={{ padding: "0.5rem 0.6rem", color: "var(--color-text3)", whiteSpace: "nowrap" }}>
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
