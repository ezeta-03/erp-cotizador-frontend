import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getEstadisticasCotizaciones } from '../api/stats';
import { getCotizaciones } from '../api/cotizaciones';
import { DollarSign, CheckCircle, Clock, FileText, ArrowRight } from 'lucide-react';
import DataTable from "../components/ui/DataTable";
import AlertasCobro from '../coomponents/AlertasCobro';
import AlertasDetraccion from '../coomponents/AlertasDetraccion';
import Spinner from '../coomponents/Spinner';
import { soles, solesCompacto } from "../utils/formato";
import { token } from '../styles/tokens';
import ResumenErp from '../components/dashboard/ResumenErp';
import { DistribucionDonut, MontosBarras } from './DashboardCharts';
import d from './Dashboard.module.scss';

const ESTADOS = [
  { key: 'APROBADA',     label: 'Aprobadas (por facturar)', color: () => token('--color-success') || '#059669' },
  { key: 'FACTURADA',    label: 'Facturadas',               color: () => token('--chart-2') || '#1e4a5c' },
  { key: 'PENDIENTE',    label: 'Pendientes de respuesta',  color: () => token('--color-warning') || '#d97706' },
  { key: 'RENEGOCIACION', label: 'En renegociación',        color: () => token('--color-danger') || '#dc2626' },
];

function Kpi({ label, value, sub, icono }) {
  return (
    <div className="sh-kpi">
      <div className={d.kpiHead}>
        <span className="sh-kpi-label">{label}</span>
        <span className={d.kpiIcon}>{icono}</span>
      </div>
      <span className="sh-kpi-value">{value}</span>
      {sub && <span className="sh-kpi-sub">{sub}</span>}
    </div>
  );
}

export default function ContableDashboard() {
  const navigate = useNavigate();
  const [estadisticas, setEstadisticas] = useState(null);
  const [pendientesFacturar, setPendientesFacturar] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    try {
      setLoading(true);
      const [statsRes, cotizacionesRes] = await Promise.all([
        getEstadisticasCotizaciones(),
        getCotizaciones(),
      ]);
      setEstadisticas(statsRes);
      const aprobadas = (cotizacionesRes || []).filter((c) => c.estado === 'APROBADA');
      setPendientesFacturar(aprobadas.slice(0, 8));
    } catch (error) {
      console.error('Error cargando datos contable:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) =>
    new Intl.DateTimeFormat('es-PE', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(dateString));

  if (loading) {
    return (
      <div className="sh-page" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.75rem", minHeight: "40vh", color: "var(--color-text2)" }}>
        <Spinner size={24} /> Cargando datos...
      </div>
    );
  }

  const e = estadisticas || {};
  const totalCot = Object.values(e).reduce((s, x) => s + (x.count || 0), 0);
  const totalMonto = Object.values(e).reduce((s, x) => s + (x.total || 0), 0);
  const itemsEstado = ESTADOS.map((es) => ({
    name: es.label,
    value: e[es.key]?.count || 0,
    monto: e[es.key]?.total || 0,
    color: es.color(),
  }));

  return (
    <div className="sh-page">
      <div className="sh-page-head">
        <div>
          <h1 className="sh-page-title">Dashboard contabilidad</h1>
          <div className="sh-breadcrumb">Facturación y estado de las cotizaciones</div>
        </div>
        <button className="sh-btn-primary" onClick={() => navigate('/erp/contable/facturar')}>
          <DollarSign size={18} /> Ir a facturar
        </button>
      </div>

      <ResumenErp />

      <div className="sh-kpi-grid">
        <Kpi label="Aprobadas por facturar" value={e.APROBADA?.count || 0} sub={soles(e.APROBADA?.total || 0)} icono={<CheckCircle size={18} />} />
        <Kpi label="Facturadas" value={e.FACTURADA?.count || 0} sub={soles(e.FACTURADA?.total || 0)} icono={<DollarSign size={18} />} />
        <Kpi label="Pendientes de respuesta" value={e.PENDIENTE?.count || 0} sub={soles(e.PENDIENTE?.total || 0)} icono={<Clock size={18} />} />
        <Kpi label="Total cotizaciones" value={totalCot} sub={`${solesCompacto(totalMonto)} con y sin IGV`} icono={<FileText size={18} />} />
      </div>

      <div className={d['grid-main']}>
        <section className="sh-card">
          <div className={d.cardHead}>
            <div>
              <h2 className={d.cardTitle}>Montos por estado</h2>
              <p className={d.cardSub}>Suma de cotizaciones en cada estado</p>
            </div>
          </div>
          <MontosBarras items={itemsEstado} />
        </section>

        <section className="sh-card">
          <div className={d.cardHead}>
            <div>
              <h2 className={d.cardTitle}>Distribución</h2>
              <p className={d.cardSub}>Cantidad de cotizaciones por estado</p>
            </div>
          </div>
          <DistribucionDonut items={itemsEstado.map((i) => ({ name: i.name, value: i.value, color: i.color }))} />
        </section>
      </div>

      <section className="sh-card">
        <div className={d.cardHead}>
          <div>
            <h2 className={d.cardTitle}>Cotizaciones aprobadas para facturar</h2>
            <p className={d.cardSub}>Las 8 más recientes</p>
          </div>
          <button className="sh-btn" onClick={() => navigate('/erp/contable/facturar')}>
            Ver todas <ArrowRight size={15} />
          </button>
        </div>
        <DataTable
          rows={pendientesFacturar}
          empty="No hay cotizaciones pendientes de facturar"
          columns={[
            { key: "numero", label: "N°", width: "110px", render: (c) => <span className="sh-badge sh-badge-accent">#{c.numero}</span> },
            { key: "cliente", label: "Cliente", render: (c) => c.cliente?.nombreComercial },
            { key: "vendedor", label: "Vendedor", width: "160px", render: (c) => c.usuario?.nombre },
            { key: "fecha", label: "Fecha aprobación", width: "150px", render: (c) => formatDate(c.respondidaAt || c.createdAt) },
            { key: "total", label: "Total", align: "right", width: "130px", render: (c) => <strong>{soles(c.total)}</strong> },
          ]}
        />
      </section>

      <div className={d['grid-half']}>
        <AlertasCobro rol="contable" />
        <AlertasDetraccion rol="contable" />
      </div>
    </div>
  );
}
