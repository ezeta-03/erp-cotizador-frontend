// src/dashboards/VentasDashboard.jsx
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getProgresoMeta, getCotizacionesPorDia, getEstadisticasCotizaciones } from '../api/stats';
import { getCotizaciones } from '../api/cotizaciones';
import { FileText, CheckCircle, Clock, Target, TrendingUp, Calendar, ArrowRight } from 'lucide-react';
import Spinner from '../coomponents/Spinner';
import { soles, solesCompacto } from "../utils/formato";
import { token } from '../styles/tokens';
import ResumenErp from '../components/dashboard/ResumenErp';
import { CotizacionesPorDiaChart, MetaDonut, DistribucionDonut } from './DashboardCharts';
import { toneColor } from './tono';
import d from './Dashboard.module.scss';

const ESTADO_BADGE = {
  PENDIENTE: { cls: 'sh-badge-warn', text: 'Pendiente' },
  APROBADA: { cls: 'sh-badge-ok', text: 'Aprobada' },
  FACTURADA: { cls: 'sh-badge-info', text: 'Facturada' },
  RENEGOCIACION: { cls: 'sh-badge-danger', text: 'Renegociación' },
};

const ESTADO_COLOR = {
  APROBADA: () => token('--color-success') || '#059669',
  FACTURADA: () => token('--chart-2') || '#1e4a5c',
  PENDIENTE: () => token('--color-warning') || '#d97706',
  RENEGOCIACION: () => token('--color-danger') || '#dc2626',
};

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

export default function VentasDashboard() {
  const navigate = useNavigate();
  const [progreso, setProgreso] = useState(null);
  const [cotizacionesPorDia, setCotizacionesPorDia] = useState([]);
  const [estadisticas, setEstadisticas] = useState(null);
  const [cotizacionesRecientes, setCotizacionesRecientes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    try {
      setLoading(true);
      const [progresoRes, cotizacionesRes, statsRes, cotizacionesListRes] = await Promise.all([
        getProgresoMeta(),
        getCotizacionesPorDia(),
        getEstadisticasCotizaciones(),
        getCotizaciones(),
      ]);
      setProgreso(progresoRes);
      setCotizacionesPorDia(cotizacionesRes);
      setEstadisticas(statsRes);
      setCotizacionesRecientes(cotizacionesListRes?.slice(0, 6) || []);
    } catch (error) {
      console.error('Error al cargar datos:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) =>
    new Intl.DateTimeFormat('es-PE', { day: '2-digit', month: 'short' }).format(new Date(dateString));

  if (loading) {
    return (
      <div className="sh-page" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.75rem", minHeight: "40vh", color: "var(--color-text2)" }}>
        <Spinner size={24} /> Cargando estadísticas...
      </div>
    );
  }

  const e = estadisticas || {};
  const totalCot = Object.values(e).reduce((s, x) => s + (x.count || 0), 0);
  const pct = progreso?.meta > 0 ? (progreso.avance / progreso.meta) * 100 : 0;
  const tono = toneColor(pct);
  const distribucion = Object.keys(ESTADO_BADGE).map((k) => ({
    name: ESTADO_BADGE[k].text,
    value: e[k]?.count || 0,
    color: ESTADO_COLOR[k](),
  }));

  return (
    <div className="sh-page">
      <div className="sh-page-head">
        <div>
          <h1 className="sh-page-title">Dashboard de ventas</h1>
          <div className="sh-breadcrumb">Tu desempeño y progreso hacia la meta mensual</div>
        </div>
        <button className="sh-btn" onClick={() => navigate('/erp/ventas/historial')}>
          Ver historial <ArrowRight size={15} />
        </button>
      </div>

      <ResumenErp />

      <div className="sh-kpi-grid">
        <Kpi label="Meta del mes" value={solesCompacto(progreso?.meta || 0)} icono={<Target size={18} />} sub="Meta asignada" />
        <Kpi label="Aprobado" value={solesCompacto(progreso?.avance || 0)} icono={<TrendingUp size={18} />} tono={tono} progreso={pct} sub={`${pct.toFixed(0)}% de la meta`} />
        <Kpi label="Falta para la meta" value={solesCompacto(Math.max((progreso?.meta || 0) - (progreso?.avance || 0), 0))} icono={<Clock size={18} />} sub="Monto restante" />
        <Kpi label="Cotizaciones" value={totalCot} icono={<FileText size={18} />} sub={`${e.APROBADA?.count || 0} aprobadas · ${e.FACTURADA?.count || 0} facturadas`} />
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
              <h2 className={d.cardTitle}>Meta mensual</h2>
              <p className={d.cardSub}>Avance frente a la meta</p>
            </div>
          </div>
          {progreso && <MetaDonut meta={progreso.meta} avance={progreso.avance} titulo="de la meta" />}
        </section>
      </div>

      <div className={d['grid-half']}>
        <section className="sh-card">
          <div className={d.cardHead}>
            <div>
              <h2 className={d.cardTitle}>Cotizaciones recientes</h2>
              <p className={d.cardSub}>Últimas 6 cotizaciones</p>
            </div>
            <button className="sh-btn" onClick={() => navigate('/erp/ventas/historial')}>Ver todas</button>
          </div>

          {cotizacionesRecientes.length === 0 ? (
            <p className={d.cardSub}>No hay cotizaciones aún. Crea tu primera cotización para comenzar.</p>
          ) : (
            <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column' }}>
              {cotizacionesRecientes.map((cot) => {
                const b = ESTADO_BADGE[cot.estado] || ESTADO_BADGE.PENDIENTE;
                return (
                  <li
                    key={cot.id}
                    onClick={() => navigate('/erp/ventas/historial')}
                    style={{
                      display: 'grid', gridTemplateColumns: 'minmax(0,1fr) auto', gap: '0.5rem',
                      padding: '0.7rem 0.25rem', borderTop: '1px solid var(--color-border2)', cursor: 'pointer',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <strong style={{ fontSize: 'var(--text-base)', color: 'var(--color-text1)' }}>{cot.numero}</strong>
                      <div style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text3)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {cot.cliente?.nombreComercial || cot.cliente?.nombre || 'Sin cliente'}
                      </div>
                      <div style={{ marginTop: '0.35rem', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                        <span className={`sh-badge ${b.cls}`}>{b.text}</span>
                        <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text3)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <Calendar size={12} /> {formatDate(cot.createdAt)}
                        </span>
                      </div>
                    </div>
                    <strong style={{ alignSelf: 'center', fontVariantNumeric: 'tabular-nums' }}>{soles(cot.total)}</strong>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="sh-card">
          <div className={d.cardHead}>
            <div>
              <h2 className={d.cardTitle}>Cotizaciones por estado</h2>
              <p className={d.cardSub}>Distribución de tus cotizaciones</p>
            </div>
            <CheckCircle size={18} style={{ color: 'var(--color-text3)' }} />
          </div>
          <DistribucionDonut items={distribucion} />
        </section>
      </div>
    </div>
  );
}
