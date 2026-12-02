import { useEffect, useState } from "react";
import { Calculator, Lock, RefreshCw, Wallet } from "lucide-react";
import { Button, Field } from "../ui";
import DataTable from "../ui/DataTable";
import { KpiFinanzas, TarjetaGrafica } from "../finanzas/KpiFinanzas";
import { getCuentasFinancieras } from "../../api/cajaBancos";
import { soles } from "../../utils/formato";
import Ayuda from "../ayuda/Ayuda";
import Spinner from "../../coomponents/Spinner";
import {
  getPlanillas, getPlanilla, crearPlanilla, recalcularPlanilla, guardarDescuentoPlanilla, cerrarPlanilla, pagarPlanilla,
} from "../../api/planillaRRHH";
import styles from "./PlanillaRRHH.module.scss";

const hoyIso = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Lima" });
const fechaCorta = (iso) => (iso ? iso.slice(0, 10).split("-").reverse().join("/") : "—");
const otrosDe = (p) => Object.fromEntries(p.detalles.map((d) => [d.empleadoId, String(d.otrosDescuentos)]));

// Planilla mensual: calcula sueldos, faltas, tardanzas y comisiones; se cierra y se paga desde una cuenta.
export default function PlanillaRRHH({ mes: periodo, esAdmin, notify }) {
  const [lista, setLista] = useState(null);
  const [actual, setActual] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [cuentas, setCuentas] = useState([]);
  const [pago, setPago] = useState({ cuentaFinancieraId: "", fecha: hoyIso(), numeroOperacion: "" });
  const [otros, setOtros] = useState({});

  useEffect(() => {
    getPlanillas().then(setLista).catch(() => notify("No se pudieron cargar las planillas", "error"));
    getCuentasFinancieras()
      .then((d) => {
        const pen = d.cuentas.filter((c) => c.activo && c.moneda === "PEN");
        setCuentas(pen);
        const bn = pen.find((c) => c.tipo === "BANCO") || pen[0];
        if (bn) setPago((p) => ({ ...p, cuentaFinancieraId: String(bn.id) }));
      })
      .catch(() => setCuentas([]));
  }, [notify]);

  const recargarLista = () => getPlanillas().then(setLista).catch(() => {});

  const mostrar = (p) => {
    setActual(p);
    setOtros(otrosDe(p));
  };

  const abrir = async (id) => {
    setOcupado(true);
    try {
      mostrar(await getPlanilla(id));
    } catch {
      notify("No se pudo abrir la planilla", "error");
    } finally {
      setOcupado(false);
    }
  };

  const accion = async (fn, mensaje) => {
    setOcupado(true);
    try {
      mostrar(await fn());
      notify(mensaje, "success");
      recargarLista();
    } catch (err) {
      notify(err.response?.data?.message || "No se pudo completar la acción", "error");
    } finally {
      setOcupado(false);
    }
  };

  const abierta = actual?.estado === "ABIERTA";
  const cerrada = actual?.estado === "CERRADA";
  const pagada = !!actual?.pagadaAt;

  return (
    <>
      <div className={styles.barra}>
        {esAdmin && (
          <Button icon={Calculator} loading={ocupado} onClick={() => accion(() => crearPlanilla(periodo), "Planilla lista")}>
            Calcular planilla del mes
          </Button>
        )}
      </div>

      <TarjetaGrafica titulo={<>Planillas<Ayuda pantalla="planilla" /></>} sub="Haz clic en una fila para verla">
        {!lista ? <div className={styles.cargando}><Spinner size={18} /> Cargando…</div> : (
          <DataTable
            rows={lista}
            empty="Aún no hay planillas. Calcula la del mes."
            onRowClick={(p) => abrir(p.id)}
            columns={[
              { key: "periodo", label: "Periodo", width: "120px", render: (p) => <strong>{p.periodo}</strong> },
              { key: "estado", label: "Estado", width: "120px", render: (p) => (p.estado === "CERRADA" ? (p.pagadaAt ? "Pagada" : "Cerrada") : "Abierta") },
              { key: "totalComision", label: "Comisiones", align: "right", width: "130px", render: (p) => soles(p.totalComision) },
              { key: "totalNeto", label: "Neto a pagar", align: "right", width: "150px", render: (p) => soles(p.totalNeto) },
            ]}
          />
        )}
      </TarjetaGrafica>

      {actual && (
        <>
          <div className={styles.kpis}>
            <KpiFinanzas destacada label={`Neto a pagar ${actual.periodo}`} valor={soles(actual.totalNeto)} />
            <KpiFinanzas label="Comisiones" valor={soles(actual.totalComision)} />
            <KpiFinanzas label="Empleados en planilla" valor={actual.detalles.length} />
          </div>

          <TarjetaGrafica titulo={`Detalle ${actual.periodo}`} sub={abierta ? "Puedes editar otros descuentos y recalcular" : "Planilla cerrada: no se modifica"}>
            <div className={styles.barra} style={{ marginBottom: "0.75rem" }}>
              <span className={styles.sub}>Estado: {cerrada ? (pagada ? "pagada" : "cerrada") : "abierta"}</span>
              {esAdmin && abierta && (
                <div style={{ display: "flex", gap: "0.5rem" }}>
                  <Button variant="secondary" icon={RefreshCw} loading={ocupado} onClick={() => accion(() => recalcularPlanilla(actual.id), "Planilla recalculada")}>Recalcular</Button>
                  <Button icon={Lock} loading={ocupado} onClick={() => accion(() => cerrarPlanilla(actual.id), "Planilla cerrada y enviada al Libro Mayor")}>Cerrar planilla</Button>
                </div>
              )}
            </div>
            <DataTable
              rows={actual.detalles}
              rowKey="empleadoId"
              empty="Sin empleados activos en esta planilla"
              columns={[
                { key: "nombre", label: "Empleado", render: (d) => <strong>{d.empleado.nombres}</strong> },
                { key: "sueldoBase", label: "Sueldo", align: "right", width: "110px", render: (d) => soles(d.sueldoBase) },
                { key: "asignacion", label: "Asignación", align: "right", width: "110px", render: (d) => soles(d.asignacion) },
                { key: "faltas", label: "Faltas", align: "right", width: "130px", render: (d) => `${d.diasFalta} (${soles(d.faltasDescuento)})` },
                { key: "tardanza", label: "Tardanza", align: "right", width: "150px", render: (d) => `${d.tardanzaMinutos} min (${soles(d.tardanzaDescuento)})` },
                { key: "comision", label: "Comisión", align: "right", width: "110px", render: (d) => soles(d.comision) },
                { key: "otros", label: "Otros desc.", align: "right", width: "170px", render: (d) => (abierta && esAdmin ? (
                  <span style={{ display: "inline-flex", gap: "0.3rem", alignItems: "center" }}>
                    <input className={styles.input} style={{ width: 90, height: 30 }} type="number" min="0" step="any"
                      value={otros[d.empleadoId] ?? ""} onChange={(e) => setOtros((o) => ({ ...o, [d.empleadoId]: e.target.value }))} />
                    <Button size="sm" variant="ghost" onClick={() => accion(() => guardarDescuentoPlanilla(actual.id, d.empleadoId, Number(otros[d.empleadoId] || 0)), "Descuento guardado")}>OK</Button>
                  </span>
                ) : soles(d.otrosDescuentos)) },
                { key: "neto", label: "Neto", align: "right", width: "120px", render: (d) => <strong>{soles(d.neto)}</strong> },
              ]}
            />
          </TarjetaGrafica>

          {esAdmin && cerrada && !pagada && (
            <TarjetaGrafica titulo="Pago de la planilla" sub="Sale de la cuenta que elijas en Caja y Bancos">
              <div className={styles.grid2}>
                <Field as="select" label="Cuenta" value={pago.cuentaFinancieraId} onChange={(e) => setPago((p) => ({ ...p, cuentaFinancieraId: e.target.value }))}>
                  {cuentas.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                </Field>
                <Field label="Fecha de pago" type="date" value={pago.fecha} max={hoyIso()} onChange={(e) => setPago((p) => ({ ...p, fecha: e.target.value }))} />
                <Field label="N.° de operación" value={pago.numeroOperacion} onChange={(e) => setPago((p) => ({ ...p, numeroOperacion: e.target.value }))} />
                <Button icon={Wallet} loading={ocupado} onClick={() => accion(() => pagarPlanilla(actual.id, { ...pago, cuentaFinancieraId: Number(pago.cuentaFinancieraId) }), "Pago de planilla registrado")}>
                  Registrar pago
                </Button>
              </div>
            </TarjetaGrafica>
          )}
          {pagada && <p className={styles.sub}>Pagada el {fechaCorta(actual.pagadaAt)}{actual.numeroOperacion ? ` · operación ${actual.numeroOperacion}` : ""}.</p>}
        </>
      )}
    </>
  );
}
