import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { FileText, CheckCircle, Clock, AlertTriangle, Wallet, Landmark } from "lucide-react";
import { getDashboardCliente } from "../../api/dashboardCliente";
import { soles, solesCompacto } from "../../utils/formato";
import Spinner from "../../coomponents/Spinner";
import DataTable from "../ui/DataTable";
import { KpiFinanzas, TarjetaGrafica } from "../finanzas/KpiFinanzas";
import { DONA, FIN } from "../finanzas/paleta";
import styles from "./ResumenCliente.module.scss";

const ETIQUETA_ESTADO = {
  PENDIENTE: "Pendiente",
  APROBADA: "Aprobada",
  FACTURADA: "Facturada",
  RECHAZADA: "Rechazada",
  RENEGOCIACION: "Renegociación",
  PAGADO: "Pagado",
  PARCIAL: "Parcial",
  VENCIDO: "Vencido",
  PENDIENTE_PAGO: "Pendiente",
};
const tooltipStyle = { background: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: "var(--radius-md)", fontSize: 12, boxShadow: "var(--shadow-soft)" };
const dinero = (moneda) => (v) => (moneda === "USD" ? `US$ ${Number(v).toFixed(2)}` : soles(v));

// Resumen del cliente: cuánto ha cotizado, qué tiene pendiente de respuesta y qué debe pagar.
export default function ResumenCliente() {
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let vivo = true;
    getDashboardCliente()
      .then((d) => { if (vivo) setDatos(d); })
      .catch((err) => { if (vivo) setError(err.response?.data?.message || "No se pudo cargar tu resumen"); });
    return () => { vivo = false; };
  }, []);

  if (error) return <p className={styles.error}>{error}</p>;
  if (!datos) return <div className={styles.cargando}><Spinner size={18} /> Cargando tu resumen…</div>;
  if (!datos.vinculado) return <p className={styles.error}>Tu usuario aún no está vinculado a un cliente. Consulta con tu asesor.</p>;

  const c = datos.cotizaciones;
  const p = datos.pagos;
  const saldoPEN = p.porPagar.PEN || 0;
  const saldoUSD = p.porPagar.USD || 0;

  return (
    <section className={styles.wrap}>
      <div className={styles.cabecera}>
        <div>
          <h2 className={styles.titulo}>Hola, {datos.cliente}</h2>
          <p className={styles.sub}>Tus cotizaciones y lo que tienes por pagar</p>
        </div>
      </div>

      <div className={styles.kpis}>
        <KpiFinanzas label="Cotizaciones" valor={c.total} icono={<FileText size={16} />} />
        <KpiFinanzas destacada label="Pendientes de tu respuesta" valor={c.pendientesRespuesta.cantidad}
          nota={soles(c.pendientesRespuesta.monto)} icono={<Clock size={16} />} />
        <KpiFinanzas label="Aprobadas" valor={soles(c.aprobadas.monto)} nota={`${c.aprobadas.cantidad} cotización(es)`} icono={<CheckCircle size={16} />} />
        <KpiFinanzas label="Por pagar" valor={saldoPEN ? soles(saldoPEN) : "S/ 0.00"}
          nota={saldoUSD ? `US$ ${saldoUSD.toFixed(2)} en dólares` : "Sin saldo en dólares"} icono={<Wallet size={16} />} />
        <KpiFinanzas alerta={p.vencidos > 0} label="Pagos vencidos" valor={p.vencidos}
          nota={p.vencidos ? "Revisa tus facturas" : "Al día"} icono={<AlertTriangle size={16} />} />
        <KpiFinanzas label="Detracción por depositar" valor={soles(p.detraccionPorDepositar)}
          nota="Lo que depositas en el Banco de la Nación" icono={<Landmark size={16} />} />
      </div>

      <div className={styles.graficas}>
        <TarjetaGrafica titulo="Cotizado y aprobado por mes" sub="En soles">
          {c.mensual.length === 0 ? <p className={styles.vacio}>Aún no tienes cotizaciones</p> : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={c.mensual} margin={{ top: 10, right: 8, left: -8, bottom: 0 }} barGap={4}>
                <CartesianGrid stroke={FIN.grid} strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="mes" tick={{ fill: FIN.tenue, fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={(v) => solesCompacto(v)} width={70} tick={{ fill: FIN.tenue, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v) => soles(v)} contentStyle={tooltipStyle} cursor={{ fill: FIN.cursor }} />
                <Bar dataKey="cotizado" name="Cotizado" fill="var(--color-accent-light)" stroke={FIN.acento} strokeWidth={1} radius={[6, 6, 0, 0]} maxBarSize={30} />
                <Bar dataKey="aprobado" name="Aprobado" fill={FIN.acento} radius={[6, 6, 0, 0]} maxBarSize={30} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </TarjetaGrafica>

        <TarjetaGrafica titulo="Cotizaciones por estado" sub="Cantidad">
          {c.estados.length === 0 ? <p className={styles.vacio}>Sin cotizaciones</p> : (
            <>
              <ResponsiveContainer width="100%" height={190}>
                <PieChart>
                  <Pie data={c.estados} dataKey="cantidad" nameKey="estado" innerRadius="62%" outerRadius="90%" paddingAngle={2} stroke="none" isAnimationActive={false}>
                    {c.estados.map((e, i) => <Cell key={e.estado} fill={DONA[i % DONA.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
              <ul className={styles.leyenda}>
                {c.estados.map((e, i) => (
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

      <TarjetaGrafica titulo="Facturas y boletas por pagar" sub="Ordenadas por vencimiento">
        <DataTable
          rows={p.pendientes}
          empty="No tienes pagos pendientes"
          columns={[
            { key: "numero", label: "Comprobante", width: "150px", render: (f) => <strong>{f.numero}</strong> },
            { key: "total", label: "Total", align: "right", width: "120px", render: (f) => dinero(f.moneda)(f.total) },
            { key: "saldo", label: "Saldo", align: "right", width: "120px", render: (f) => <strong>{dinero(f.moneda)(f.saldo)}</strong> },
            { key: "vencimiento", label: "Vence", width: "120px", render: (f) => (f.vencimiento ? f.vencimiento.split("-").reverse().join("/") : "—") },
            { key: "estado", label: "Estado", width: "120px", render: (f) => (
              <span className={`sh-badge ${f.estado === "VENCIDO" ? "sh-badge-danger" : f.estado === "PARCIAL" ? "sh-badge-info" : "sh-badge-warn"}`}>
                {ETIQUETA_ESTADO[f.estado] || f.estado}
              </span>
            ) },
          ]}
        />
      </TarjetaGrafica>
    </section>
  );
}
