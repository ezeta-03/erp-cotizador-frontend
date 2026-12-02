import { useCallback, useEffect, useMemo, useState } from "react";
import { Landmark, AlertTriangle, Wallet } from "lucide-react";
import DataTable from "../ui/DataTable";
import { Button, Field } from "../ui";
import { getDetracciones, depositarDetraccion } from "../../api/detracciones";
import { getCuentasFinancieras } from "../../api/cajaBancos";
import { soles } from "../../utils/formato";
import { useToast } from "../../coomponents/Toast";
import { KpiFinanzas, TarjetaGrafica } from "./KpiFinanzas";
import finStyles from "./finanzas.module.scss";

const hoyIso = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Lima" });
const fechaCorta = (iso) => (iso ? iso.split("-").reverse().join("/") : "—");

// Detracciones que debemos depositar en el Banco de la Nación porque el cliente nos pagó
// el 100 %, con vencimiento (5.º día hábil siguiente al cobro). El depósito se registra
// como traslado: sale de una cuenta y entra a la del BN.
export default function DetraccionesPorDepositar({ onCambio }) {
  const [datos, setDatos] = useState(null);
  const [cuentas, setCuentas] = useState([]);
  const [seleccion, setSeleccion] = useState("");
  const [form, setForm] = useState({ cuentaOrigenId: "", cuentaFinancieraId: "", monto: "", fecha: hoyIso(), numeroOperacion: "" });
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);
  const { show: showToast, ToastNode } = useToast();

  const cargar = useCallback(() => {
    getDetracciones("PENDIENTE").then(setDatos).catch(() => setDatos({ filas: [], totales: { pendiente: 0, vencido: 0, cantidadPendientes: 0 } }));
  }, []);

  useEffect(() => {
    cargar();
    getCuentasFinancieras()
      .then((d) => {
        const pen = d.cuentas.filter((c) => c.activo && c.moneda === "PEN");
        setCuentas(pen);
        const bn = pen.find((c) => c.tipo === "DETRACCIONES");
        const origen = pen.find((c) => c.tipo === "BANCO") || pen.find((c) => c.tipo !== "DETRACCIONES");
        setForm((f) => ({ ...f, cuentaFinancieraId: bn ? String(bn.id) : "", cuentaOrigenId: origen ? String(origen.id) : "" }));
      })
      .catch(() => setCuentas([]));
  }, [cargar]);

  const filas = useMemo(() => datos?.filas || [], [datos]);
  const seleccionada = useMemo(() => filas.find((f) => String(f.id) === seleccion), [filas, seleccion]);
  const cuentasBn = cuentas.filter((c) => c.tipo === "DETRACCIONES");
  const cuentasOrigen = cuentas.filter((c) => c.tipo !== "DETRACCIONES");
  const elegir = (id) => {
    setSeleccion(id);
    const f = filas.find((x) => String(x.id) === id);
    setForm((prev) => ({ ...prev, monto: f ? String(Math.round(f.monto)) : "" }));
  };
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const depositar = async () => {
    setGuardando(true);
    setError(null);
    try {
      await depositarDetraccion(seleccionada.id, {
        cuentaOrigenId: Number(form.cuentaOrigenId),
        cuentaFinancieraId: Number(form.cuentaFinancieraId),
        monto: Number(form.monto),
        fecha: form.fecha,
        numeroOperacion: form.numeroOperacion,
      });
      showToast(`Detracción ${seleccionada.numero} registrada como depositada`, "success");
      setSeleccion("");
      setForm((f) => ({ ...f, monto: "", numeroOperacion: "" }));
      cargar();
      onCambio?.();
    } catch (err) {
      setError(err.response?.data?.message || "No se pudo registrar el depósito");
    } finally {
      setGuardando(false);
    }
  };

  if (!datos) return null;
  const totales = datos.totales;

  return (
    <>
      {ToastNode}
      <div className={finStyles.kpis}>
        <KpiFinanzas destacada label="Detracciones por depositar" valor={soles(totales.pendiente)}
          nota={`${totales.cantidadPendientes} pendiente${totales.cantidadPendientes === 1 ? "" : "s"} en el Banco de la Nación`} icono={<Landmark size={16} />} />
        <KpiFinanzas alerta={totales.vencido > 0} label="Vencidas" valor={soles(totales.vencido)}
          nota="Ya pasó el 5.º día hábil tras el cobro" icono={<AlertTriangle size={16} />} />
      </div>

      <TarjetaGrafica titulo="Detracciones por depositar" ayuda="detraccionPorDepositar" sub="El cliente pagó el 100 % · vencen el 5.º día hábil siguiente al cobro">
        {filas.length > 0 && (
          <div style={{ display: "grid", gap: "0.6rem", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", alignItems: "end", marginBottom: "0.75rem" }}>
            <Field as="select" label="Detracción a depositar" value={seleccion} onChange={(e) => elegir(e.target.value)}>
              <option value="">Elige una…</option>
              {filas.map((f) => <option key={f.id} value={f.id}>{f.numero} · {f.cliente} · {soles(f.monto)}</option>)}
            </Field>
            <Field as="select" label="Sale de" value={form.cuentaOrigenId} onChange={(e) => set("cuentaOrigenId", e.target.value)}>
              <option value="">Elige la cuenta</option>
              {cuentasOrigen.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </Field>
            <Field as="select" label="Entra a (Banco de la Nación)" value={form.cuentaFinancieraId} onChange={(e) => set("cuentaFinancieraId", e.target.value)}>
              <option value="">{cuentasBn.length ? "Elige la cuenta" : "Crea una cuenta tipo Detracciones"}</option>
              {cuentasBn.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </Field>
            <Field label="Monto depositado (S/)" type="number" step="any" min="0" value={form.monto} onChange={(e) => set("monto", e.target.value)} />
            <Field label="Fecha del depósito" type="date" value={form.fecha} max={hoyIso()} onChange={(e) => set("fecha", e.target.value)} />
            <Field label="N.° de operación" value={form.numeroOperacion} onChange={(e) => set("numeroOperacion", e.target.value)} />
            <Button icon={Wallet} loading={guardando} disabled={!seleccionada || !form.cuentaOrigenId || !form.cuentaFinancieraId || !form.fecha || !(Number(form.monto) > 0)} onClick={depositar}>
              Registrar depósito
            </Button>
          </div>
        )}
        {error && <p style={{ color: "var(--badge-red-text)", fontSize: "var(--text-sm)", margin: "0 0 0.5rem" }}>{error}</p>}
        <DataTable
          rows={filas}
          rowKey="id"
          empty="No hay detracciones pendientes de depositar"
          columns={[
            { key: "numero", label: "Comprobante", width: "130px", render: (f) => <strong>{f.numero}</strong> },
            { key: "cliente", label: "Cliente" },
            { key: "monto", label: "Monto", align: "right", width: "120px", render: (f) => <strong>{soles(f.monto)}</strong> },
            { key: "vencimiento", label: "Vence", width: "110px", render: (f) => fechaCorta(f.vencimiento) },
            { key: "estado", label: "Estado", width: "120px", render: (f) => (
              <span className={`sh-badge ${f.vencido ? "sh-badge-danger" : "sh-badge-warn"}`}>{f.vencido ? "Vencida" : "Pendiente"}</span>
            ) },
          ]}
        />
      </TarjetaGrafica>
    </>
  );
}
