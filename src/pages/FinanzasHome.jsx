import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeftRight, ArrowRight, BookOpen, DollarSign, HandCoins, Receipt, TrendingDown, TrendingUp, Wallet,
} from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import useAuth from "../auth/useAuth";
import useModulosHabilitados from "../hooks/useModulosHabilitados";
import { getCuentasFinancieras } from "../api/cajaBancos";
import { getCuentasPorCobrar, getCuentasPorPagar } from "../api/cuentas";
import { getFlujoEfectivo } from "../api/flujoEfectivo";
import { monto, soles, solesCompacto } from "../utils/formato";
import Ayuda from "../components/ayuda/Ayuda";
import { EJE, FIN, LEYENDA, TOOLTIP_STYLE, coloresDona } from "../components/finanzas/paleta";
import Spinner from "../coomponents/Spinner";
import styles from "./FinanzasHome.module.scss";

// Las secciones conservan su propia URL (/erp/{rol}/…) y su permiso por rol.
const SECCIONES = [
  { id: "facturar", label: "Facturación", description: "Emite facturas, boletas y notas electrónicas desde cotizaciones", icon: DollarSign },
  { id: "cuentas-por-cobrar", label: "Cuentas por cobrar", description: "Saldos de clientes, antigüedad, estados de cuenta y recordatorios", icon: HandCoins },
  { id: "cuentas-por-pagar", label: "Cuentas por pagar", description: "Facturas de proveedores, cuotas de paneles y pagos", icon: Receipt },
  { id: "caja-bancos", label: "Caja y Bancos", description: "Saldos de tus cuentas y caja con los cobros y pagos de cada una", icon: Wallet },
  { id: "libro-mayor", label: "Libro Mayor", description: "Saldos y movimientos por cuenta, ventas y categoría de gasto; Excel y PDF", icon: BookOpen },
  { id: "flujo-efectivo", label: "Flujo de Efectivo", description: "Cuánto entró y salió cada mes, por categoría y línea de negocio", icon: ArrowLeftRight },
];

const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const primerDiaDe = (d, mesesAtras = 0) => ymd(new Date(d.getFullYear(), d.getMonth() - mesesAtras, 1));
const etiquetaMes = (clave) => {
  const [y, m] = clave.split("-").map(Number);
  return new Intl.DateTimeFormat("es-PE", { month: "short" }).format(new Date(y, m - 1, 1)).replace(".", "");
};

function Kpi({ label, valor, nota, icono, ayuda, destacada }) {
  return (
    <div className={`sh-kpi ${destacada ? "sh-kpi-feature" : ""}`}>
      <div className="sh-kpi-head">
        <span className="sh-kpi-label">{label}{ayuda && <Ayuda concepto={ayuda} />}</span>
        <span className="sh-kpi-icon">{icono}</span>
      </div>
      <span className="sh-kpi-value">{valor}</span>
      {nota && <span className="sh-kpi-sub">{nota}</span>}
    </div>
  );
}

export default function FinanzasHome() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { habilitados } = useModulosHabilitados();
  const role = user?.role?.toLowerCase() ?? "";
  const secciones = SECCIONES.filter((s) => !habilitados || habilitados.has(s.id));

  const [datos, setDatos] = useState(null);

  useEffect(() => {
    let vivo = true;
    const hoy = new Date();
    // allSettled: si un módulo falla, el resto del dashboard sigue mostrándose.
    Promise.allSettled([
      getCuentasFinancieras(),
      getCuentasPorCobrar(),
      getCuentasPorPagar(),
      getFlujoEfectivo({ desde: primerDiaDe(hoy), hasta: ymd(hoy) }),
      getFlujoEfectivo({ desde: primerDiaDe(hoy, 5), hasta: ymd(hoy) }),
    ]).then(([caja, cxc, cxp, flujoMes, flujo6]) => {
      if (!vivo) return;
      setDatos({
        caja: caja.value ?? null,
        cxc: cxc.value ?? null,
        cxp: cxp.value ?? null,
        flujoMes: flujoMes.value ?? null,
        flujo6: flujo6.value ?? null,
      });
    });
    return () => { vivo = false; };
  }, []);

  const periodo = useMemo(
    () => new Intl.DateTimeFormat("es-PE", { month: "long", year: "numeric" }).format(new Date()),
    []
  );

  const resumen = useMemo(() => {
    if (!datos) return null;
    const cuentas = datos.caja?.cuentas ?? [];
    const saldoCaja = (moneda) => cuentas
      .filter((c) => c.activo && c.moneda === moneda)
      .reduce((s, c) => s + (c.saldo || 0), 0);
    const flujo = datos.flujoMes;
    const serie = (datos.flujo6?.meses ?? []).map((m) => ({
      mes: etiquetaMes(m.clave),
      entradas: datos.flujo6.entradas?.totales?.meses?.[m.clave] || 0,
      salidas: datos.flujo6.salidas?.totales?.meses?.[m.clave] || 0,
    }));
    const dona = cuentas
      .filter((c) => c.activo && c.moneda === "PEN" && (c.saldo || 0) > 0)
      .map((c) => ({ name: c.nombre, value: c.saldo }));
    return {
      saldoPEN: saldoCaja("PEN"),
      saldoUSD: saldoCaja("USD"),
      cxcPEN: datos.cxc?.totales?.PEN?.saldo ?? 0,
      cxcUSD: datos.cxc?.totales?.USD?.saldo ?? 0,
      cxpUSD: datos.cxp?.totales?.USD?.saldo ?? 0,
      cxcVencidas: datos.cxc?.alertas?.vencidos?.cantidad ?? 0,
      cxpPEN: datos.cxp?.totales?.PEN?.saldo ?? 0,
      cxpPorVencer: datos.cxp?.alertas?.porVencer?.cantidad ?? 0,
      entradas: flujo?.entradas?.totales?.total ?? 0,
      salidas: flujo?.salidas?.totales?.total ?? 0,
      neto: flujo?.neto?.total ?? 0,
      serie,
      dona,
    };
  }, [datos]);

  if (!resumen) {
    return (
      <div className={`sh-page ${styles.page} ${styles.cargando}`}>
        <Spinner size={24} /> Cargando finanzas…
      </div>
    );
  }

  const coloresSaldo = coloresDona(resumen.dona.map((d) => d.value));

  return (
    <div className={`sh-page ${styles.page}`}>
      <div className="sh-page-head">
        <div>
          <h1 className="sh-page-title">Dashboard de finanzas<Ayuda pantalla="finanzas" /></h1>
          <p className="sh-page-sub">Resumen de {periodo}</p>
        </div>
      </div>

      <section className="sh-kpi-grid">
        <Kpi
          label="Saldo en caja y bancos" ayuda="saldoCaja"
          valor={soles(resumen.saldoPEN)}
          nota={`${resumen.saldoUSD ? `US$ ${resumen.saldoUSD.toLocaleString("es-PE", { minimumFractionDigits: 2 })} en dólares` : "Cuentas en soles"}`}
          icono={<Wallet size={16} />}
        />
        <Kpi
          label="Por cobrar" ayuda="porCobrar"
          valor={soles(resumen.cxcPEN)}
          nota={`${resumen.cxcUSD ? `+ ${monto(resumen.cxcUSD, "USD")} · ` : ""}${resumen.cxcVencidas} vencido${resumen.cxcVencidas === 1 ? "" : "s"}`}
          icono={<HandCoins size={16} />}
        />
        <Kpi
          label="Por pagar" ayuda="porPagar"
          valor={soles(resumen.cxpPEN)}
          nota={`${resumen.cxpUSD ? `+ ${monto(resumen.cxpUSD, "USD")} · ` : ""}${resumen.cxpPorVencer} por vencer`}
          icono={<Receipt size={16} />}
        />
        <Kpi
          label="Flujo neto del mes" ayuda="flujoNeto"
          valor={soles(resumen.neto)}
          nota={`Entró ${solesCompacto(resumen.entradas)} · salió ${solesCompacto(resumen.salidas)}`}
          icono={resumen.neto >= 0 ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
          destacada
        />
      </section>

      <div className={styles.grid}>
        <section className={styles.card}>
          <div className={styles.cardHead}>
            <h2 className={styles.cardTitle}>Entradas y salidas</h2>
            <p className={styles.cardSub}>Últimos 6 meses, en soles</p>
          </div>
          {resumen.serie.length === 0 ? (
            <p className={styles.vacio}>Sin movimientos en el periodo</p>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={resumen.serie} margin={{ top: 10, right: 8, left: -8, bottom: 0 }} barGap={2}>
                <CartesianGrid stroke={FIN.grid} vertical={false} />
                <XAxis dataKey="mes" {...EJE} />
                <YAxis tickFormatter={(v) => solesCompacto(v)} width={70} {...EJE} />
                <Tooltip formatter={(v) => soles(v)} contentStyle={TOOLTIP_STYLE} isAnimationActive={false} cursor={{ fill: FIN.cursor }} />
                <Legend {...LEYENDA} />
                <Bar dataKey="entradas" name="Entradas" fill={FIN.acento} radius={[2, 2, 0, 0]} maxBarSize={24} isAnimationActive={false} />
                <Bar dataKey="salidas" name="Salidas" fill={FIN.gris} radius={[2, 2, 0, 0]} maxBarSize={24} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </section>

        <section className={styles.card}>
          <div className={styles.cardHead}>
            <h2 className={styles.cardTitle}>Saldo por cuenta</h2>
            <p className={styles.cardSub}>Cuentas activas en soles</p>
          </div>
          {resumen.dona.length === 0 ? (
            <p className={styles.vacio}>No hay cuentas con saldo en soles</p>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={190}>
                <PieChart>
                  <Pie data={resumen.dona} dataKey="value" innerRadius="62%" outerRadius="90%" paddingAngle={2} stroke="none" isAnimationActive={false}>
                    {resumen.dona.map((d, i) => <Cell key={d.name} fill={coloresSaldo[i]} />)}
                  </Pie>
                  <Tooltip formatter={(v) => soles(v)} contentStyle={TOOLTIP_STYLE} isAnimationActive={false} />
                </PieChart>
              </ResponsiveContainer>
              <ul className={styles.leyenda}>
                {resumen.dona.map((d, i) => (
                  <li key={d.name}>
                    <span className={styles.swatch} style={{ background: coloresSaldo[i] }} />
                    <span>{d.name}</span>
                    <strong>{solesCompacto(d.value)}</strong>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>

      <h2 className={styles.seccionesTitulo}>Secciones</h2>
      <section className={styles.secciones}>
        {secciones.map((sec) => {
          const Icon = sec.icon;
          return (
            <button key={sec.id} className={styles.seccion} onClick={() => navigate(`/erp/${role}/${sec.id}`)}>
              <span className={styles.seccionIcon}><Icon size={18} /></span>
              <h3 className={styles.seccionTitle}>{sec.label}</h3>
              <p className={styles.seccionDesc}>{sec.description}</p>
              <span className={styles.seccionIr}>Ingresar <ArrowRight size={13} /></span>
            </button>
          );
        })}
      </section>
    </div>
  );
}
