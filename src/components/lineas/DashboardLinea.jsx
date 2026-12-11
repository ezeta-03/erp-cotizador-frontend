import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, LabelList, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { FileText, CheckCircle, DollarSign, Percent, Receipt } from "lucide-react";
import { getDashboardLinea } from "../../api/lineas";
import { soles, solesCompacto } from "../../utils/formato";
import Spinner from "../../coomponents/Spinner";
import DataTable from "../ui/DataTable";
import { KpiFinanzas, TarjetaGrafica } from "../finanzas/KpiFinanzas";
import { EJE, FIN, LEYENDA, TOOLTIP_STYLE, coloresDona, indiceMax } from "../finanzas/paleta";
import styles from "./DashboardLinea.module.scss";

const ETIQUETA_ESTADO = {
  PENDIENTE: "Pendiente",
  APROBADA: "Aprobada",
  FACTURADA: "Facturada",
  RECHAZADA: "Rechazada",
  RENEGOCIACION: "Renegociación",
};
const tooltipProps = { contentStyle: TOOLTIP_STYLE, isAnimationActive: false };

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
  const coloresEstados = coloresDona(datos.estados.map((e) => e.cantidad));
  const claveProducto = indiceMax(datos.productos, "monto");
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
              <BarChart data={datos.mensual} margin={{ top: 10, right: 8, left: -8, bottom: 0 }} barGap={2}>
                <CartesianGrid stroke={FIN.grid} vertical={false} />
                <XAxis dataKey="mes" {...EJE} />
                <YAxis tickFormatter={(v) => solesCompacto(v)} width={70} {...EJE} />
                <Tooltip formatter={(v) => soles(v)} {...tooltipProps} cursor={{ fill: FIN.cursor }} />
                <Legend {...LEYENDA} />
                <Bar dataKey="cotizado" name="Cotizado" fill={FIN.gris} radius={[2, 2, 0, 0]} maxBarSize={24} isAnimationActive={false} />
                <Bar dataKey="aprobado" name="Aprobado" fill={FIN.acento} radius={[2, 2, 0, 0]} maxBarSize={24} isAnimationActive={false} />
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
                    {datos.estados.map((e, i) => <Cell key={e.estado} fill={coloresEstados[i]} />)}
                  </Pie>
                  <Tooltip {...tooltipProps} />
                </PieChart>
              </ResponsiveContainer>
              <ul className={styles.leyenda}>
                {datos.estados.map((e, i) => (
                  <li key={e.estado}>
                    <span className={styles.swatch} style={{ background: coloresEstados[i] }} />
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
            <BarChart data={datos.productos} layout="vertical" margin={{ top: 4, right: 90, left: 4, bottom: 0 }}>
              <XAxis type="number" hide />
              <YAxis type="category" dataKey="nombre" width={150} {...EJE} />
              <Tooltip formatter={(v) => soles(v)} {...tooltipProps} cursor={{ fill: FIN.cursor }} />
              <Bar dataKey="monto" radius={[0, 2, 2, 0]} maxBarSize={20} isAnimationActive={false}>
                {datos.productos.map((p, i) => <Cell key={p.nombre} fill={i === claveProducto ? FIN.acento : FIN.gris} />)}
                <LabelList dataKey="monto" position="right" formatter={(v) => soles(v)} style={{ fill: FIN.tinta, fontSize: 11 }} />
              </Bar>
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
