import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { FileText, CheckCircle, DollarSign, Percent, Receipt } from "lucide-react";
import { getDashboardLinea } from "../../api/lineas";
import { soles, solesCompacto } from "../../utils/formato";
import Spinner from "../../coomponents/Spinner";
import DataTable from "../ui/DataTable";
import { KpiFinanzas, TarjetaGrafica } from "../finanzas/KpiFinanzas";
import { DONA, FIN } from "../finanzas/paleta";
import { token } from "../../styles/tokens";
import styles from "./DashboardLinea.module.scss";

const ETIQUETA_ESTADO = {
  PENDIENTE: "Pendiente",
  APROBADA: "Aprobada",
  FACTURADA: "Facturada",
  RECHAZADA: "Rechazada",
  RENEGOCIACION: "Renegociación",
};
const tooltipStyle = { background: token("--color-surface"), border: `1px solid ${token("--color-border")}`, borderRadius: 8, fontSize: 12 };

// Dashboard de una línea de negocio, con la misma estructura que el de Facturación:
// KPIs, gráficas por mes y por estado, productos principales y últimas cotizaciones.
export default function DashboardLinea({ linea, titulo }) {
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let vivo = true;
    getDashboardLinea(linea)
      .then((d) => { if (vivo) setDatos(d); })
      .catch((err) => { if (vivo) setError(err.response?.data?.message || "No se pudo cargar el dashboard"); });
    return () => { vivo = false; };
  }, [linea]);

  if (error) return <p className={styles.error}>{error}</p>;
  if (!datos) return <div className={styles.cargando}><Spinner size={18} /> Cargando {titulo}…</div>;

  const k = datos.kpis;
  return (
    <div className={styles.wrap}>
      <div className={styles.kpis}>
        <KpiFinanzas label="Cotizaciones" valor={k.cotizaciones} nota={`Del ${datos.desde} al ${datos.hasta}`} icono={<FileText size={16} />} />
        <KpiFinanzas label="Cotizado" valor={soles(k.cotizado)} nota="Total de las cotizaciones" icono={<Receipt size={16} />} />
        <KpiFinanzas destacada label="Aprobado" valor={soles(k.aprobado)} nota="Aprobadas o facturadas" icono={<CheckCircle size={16} />} />
        <KpiFinanzas label="Facturado" valor={soles(k.facturado)} nota="Comprobantes aceptados por SUNAT" icono={<DollarSign size={16} />} />
        <KpiFinanzas label="Tasa de aprobación" valor={`${k.tasaAprobacion.toFixed(1)} %`} nota="Aprobadas sobre cotizadas" icono={<Percent size={16} />} />
      </div>

      <div className={styles.graficas}>
        <TarjetaGrafica titulo="Cotizado y aprobado por mes" sub="En soles">
          {datos.mensual.length === 0 ? <p className={styles.vacio}>Sin cotizaciones en el periodo</p> : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={datos.mensual} margin={{ top: 10, right: 8, left: -8, bottom: 0 }} barGap={4}>
                <CartesianGrid stroke={FIN.grid} strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="mes" tick={{ fill: FIN.tenue, fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={(v) => solesCompacto(v)} width={70} tick={{ fill: FIN.tenue, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v) => soles(v)} contentStyle={tooltipStyle} cursor={{ fill: token("--color-surface2") }} />
                <Bar dataKey="cotizado" name="Cotizado" fill="var(--color-accent-light)" stroke={FIN.acento} strokeWidth={1} radius={[6, 6, 0, 0]} maxBarSize={30} />
                <Bar dataKey="aprobado" name="Aprobado" fill={FIN.acento} radius={[6, 6, 0, 0]} maxBarSize={30} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </TarjetaGrafica>

        <TarjetaGrafica titulo="Cotizaciones por estado" sub="Cantidad">
          {datos.estados.length === 0 ? <p className={styles.vacio}>Sin cotizaciones</p> : (
            <>
              <ResponsiveContainer width="100%" height={190}>
                <PieChart>
                  <Pie data={datos.estados} dataKey="cantidad" nameKey="estado" innerRadius="62%" outerRadius="90%" paddingAngle={2} stroke="none" isAnimationActive={false}>
                    {datos.estados.map((e, i) => <Cell key={e.estado} fill={DONA[i % DONA.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
              <ul className={styles.leyenda}>
                {datos.estados.map((e, i) => (
                  <li key={e.estado}>
                    <span className={styles.swatch} style={{ background: DONA[i % DONA.length] }} />
                    <span>{ETIQUETA_ESTADO[e.estado] || e.estado}</span>
                    <strong>{e.cantidad}</strong>
                  </li>
                ))}
              </ul>
            </>
          )}
        </TarjetaGrafica>
      </div>

      <div className={styles.graficas}>
        <TarjetaGrafica titulo="Productos o servicios principales" sub="Por monto cotizado">
          <ResponsiveContainer width="100%" height={Math.max(160, datos.productos.length * 36)}>
            <BarChart data={datos.productos} layout="vertical" margin={{ top: 4, right: 16, left: 4, bottom: 0 }}>
              <CartesianGrid stroke={FIN.grid} strokeDasharray="3 3" horizontal={false} />
              <XAxis type="number" tickFormatter={(v) => solesCompacto(v)} tick={{ fill: FIN.tenue, fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="nombre" width={150} tick={{ fill: FIN.tenue, fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip formatter={(v) => soles(v)} contentStyle={tooltipStyle} cursor={{ fill: token("--color-surface2") }} />
              <Bar dataKey="monto" fill={FIN.acento} radius={[0, 6, 6, 0]} maxBarSize={22} />
            </BarChart>
          </ResponsiveContainer>
        </TarjetaGrafica>

        <TarjetaGrafica titulo="Últimas cotizaciones" sub="Las 8 más recientes">
          <DataTable
            rows={datos.ultimas}
            empty="No hay cotizaciones en el periodo"
            columns={[
              { key: "numero", label: "N°", width: "120px", render: (c) => <strong>{c.numero}</strong> },
              { key: "cliente", label: "Cliente" },
              { key: "total", label: "Total", align: "right", width: "120px", render: (c) => <span className={styles.cifra}>{soles(c.total)}</span> },
              { key: "estado", label: "Estado", width: "120px", render: (c) => ETIQUETA_ESTADO[c.estado] || c.estado },
            ]}
          />
        </TarjetaGrafica>
      </div>
    </div>
  );
}
