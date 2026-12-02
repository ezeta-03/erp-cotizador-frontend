import { useEffect, useState } from "react";
import { Save, Upload, UserPlus } from "lucide-react";
import useAuth from "../auth/useAuth";
import DataTable from "../components/ui/DataTable";
import { Button, Drawer, Field } from "../components/ui";
import { KpiFinanzas, TarjetaGrafica } from "../components/finanzas/KpiFinanzas";
import { soles } from "../utils/formato";
import { useToast } from "../coomponents/Toast";
import Spinner from "../coomponents/Spinner";
import {
  getConfigRRHH, guardarConfigRRHH, getEmpleados, crearEmpleado, actualizarEmpleado, getAsistencia, importarAsistencia,
} from "../api/rrhh";
import styles from "./RRHH.module.scss";
import PlanillaRRHH from "../components/rrhh/PlanillaRRHH";
import SelectorMes from "../components/ui/SelectorMes";

const DIAS = [["1", "Lun"], ["2", "Mar"], ["3", "Mié"], ["4", "Jue"], ["5", "Vie"], ["6", "Sáb"], ["0", "Dom"]];
const hoyMes = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Lima" }).slice(0, 7);
const VACIO_EMPLEADO = { dni: "", nombres: "", cargo: "", sueldoBase: "", asignacion: "0", fechaIngreso: "", comisionPorcentaje: "0", activo: true };

// Módulo de Recursos Humanos: asistencia (importada del reloj), empleados y reglas editables.
export default function RRHH() {
  const { user } = useAuth();
  const esAdmin = user?.role === "ADMIN";
  const [tab, setTab] = useState("asistencia");
  // El mes se comparte entre pestañas: al pasar de Asistencia a Planilla se conserva.
  const [mes, setMes] = useState(hoyMes());
  const { show: showToast, ToastNode } = useToast();

  return (
    <div className={styles.page}>
      {ToastNode}
      <div className={styles.head}>
        <div>
          <h1 className={styles.title}>Recursos humanos</h1>
          <p className={styles.sub}>Asistencia del reloj, empleados y reglas de tardanza</p>
        </div>
        <div className={styles.tabs}>
          {[["asistencia", "Asistencia"], ["planilla", "Planilla"], ["empleados", "Empleados"], ["configuracion", "Configuración"]].map(([k, label]) => (
            <button key={k} type="button" className={`${styles.tab} ${tab === k ? styles.tabActivo : ""}`} onClick={() => setTab(k)}>{label}</button>
          ))}
        </div>
      </div>

      {(tab === "asistencia" || tab === "planilla") && (
        <div>
          <SelectorMes value={mes} onChange={setMes} label="Mes" />
        </div>
      )}
      {tab === "asistencia" && <Asistencia mes={mes} notify={showToast} />}
      {tab === "planilla" && <PlanillaRRHH mes={mes} esAdmin={esAdmin} notify={showToast} />}
      {tab === "empleados" && <Empleados esAdmin={esAdmin} notify={showToast} />}
      {tab === "configuracion" && <Configuracion esAdmin={esAdmin} notify={showToast} />}
    </div>
  );
}

function Asistencia({ mes, notify }) {
  const [carga, setCarga] = useState(null); // { mes, datos } de la última consulta
  const [recarga, setRecarga] = useState(0);
  const [subiendo, setSubiendo] = useState(false);
  const [resultado, setResultado] = useState(null);
  const datos = carga?.mes === mes ? carga.datos : null;

  useEffect(() => {
    let vivo = true;
    getAsistencia(mes)
      .then((d) => { if (vivo) setCarga({ mes, datos: d }); })
      .catch(() => notify("No se pudo cargar la asistencia", "error"));
    return () => { vivo = false; };
  }, [mes, recarga, notify]);
  const cargar = () => setRecarga((n) => n + 1);

  const subir = async (e) => {
    const archivo = e.target.files?.[0];
    e.target.value = "";
    if (!archivo) return;
    setSubiendo(true);
    setResultado(null);
    try {
      const r = await importarAsistencia(archivo);
      setResultado(r);
      notify(`Se importaron ${r.importadas} marcaciones`, "success");
      cargar();
    } catch (err) {
      notify(err.response?.data?.message || "No se pudo importar el archivo", "error");
    } finally {
      setSubiendo(false);
    }
  };

  const filas = datos?.filas || [];
  const totalFaltas = filas.reduce((a, f) => a + f.faltas, 0);
  const totalTardanza = filas.reduce((a, f) => a + f.tardanzaMinutos, 0);

  return (
    <>
      <div className={styles.barra}>
        <label className={styles.subir}>
          <Upload size={16} /> {subiendo ? "Importando…" : "Importar reloj (.xlsx, .xls, .csv)"}
          <input type="file" accept=".xlsx,.xls,.csv" onChange={subir} disabled={subiendo} hidden />
        </label>
      </div>

      {resultado && (
        <div className={styles.aviso}>
          <strong>{resultado.importadas}</strong> marcaciones importadas.
          {resultado.noEncontrados.length > 0 && <> DNI sin empleado: {resultado.noEncontrados.join(", ")}.</>}
          {resultado.errores.length > 0 && <> Filas con error: {resultado.errores.slice(0, 5).map((e) => `fila ${e.fila} (${e.motivo})`).join("; ")}{resultado.errores.length > 5 ? "…" : ""}.</>}
        </div>
      )}

      <div className={styles.kpis}>
        <KpiFinanzas label="Empleados activos" valor={filas.length} icono={null} />
        <KpiFinanzas destacada label="Faltas del mes" valor={totalFaltas} nota="Días laborables sin marcación" icono={null} />
        <KpiFinanzas label="Tardanza total" valor={`${totalTardanza} min`} nota="Fuera de la tolerancia" icono={null} />
      </div>

      <TarjetaGrafica titulo="Asistencia del mes" sub={datos ? `Horario ${datos.config.horaEntrada}–${datos.config.horaSalida}, tolerancia ${datos.config.toleranciaMinutos} min` : ""}>
        {!datos ? <div className={styles.cargando}><Spinner size={18} /> Cargando…</div> : (
          <DataTable
            rows={filas}
            rowKey="empleadoId"
            empty="No hay empleados activos"
            columns={[
              { key: "nombres", label: "Empleado", render: (f) => <strong>{f.nombres}</strong> },
              { key: "dni", label: "DNI", width: "110px" },
              { key: "cargo", label: "Cargo", width: "160px" },
              { key: "diasLaborables", label: "Días laborables", align: "right", width: "130px" },
              { key: "asistencias", label: "Asistencias", align: "right", width: "120px" },
              { key: "faltas", label: "Faltas", align: "right", width: "90px", render: (f) => <span className={f.faltas ? styles.rojo : ""}>{f.faltas}</span> },
              { key: "tardanzaMinutos", label: "Tardanza (min)", align: "right", width: "140px" },
            ]}
          />
        )}
      </TarjetaGrafica>
    </>
  );
}

function Empleados({ esAdmin, notify }) {
  const [empleados, setEmpleados] = useState(null);
  const [editar, setEditar] = useState(null); // null cerrado; {} nuevo; empleado existente
  const [form, setForm] = useState(VACIO_EMPLEADO);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);

  const cargar = () => getEmpleados().then(setEmpleados).catch(() => notify("No se pudieron cargar los empleados", "error"));
  useEffect(() => { getEmpleados().then(setEmpleados).catch(() => notify("No se pudieron cargar los empleados", "error")); }, [notify]);

  const abrir = (e) => {
    setError(null);
    setEditar(e);
    setForm(e.id ? { ...VACIO_EMPLEADO, ...e, sueldoBase: String(e.sueldoBase), asignacion: String(e.asignacion), comisionPorcentaje: String(e.comisionPorcentaje) } : VACIO_EMPLEADO);
  };
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const guardar = async () => {
    setGuardando(true);
    setError(null);
    try {
      if (editar?.id) await actualizarEmpleado(editar.id, form);
      else await crearEmpleado(form);
      notify("Empleado guardado", "success");
      setEditar(null);
      cargar();
    } catch (err) {
      setError(err.response?.data?.message || "No se pudo guardar");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <>
      <div className={styles.barra}>
        <span className={styles.sub}>{empleados ? `${empleados.length} empleado(s)` : ""}</span>
        {esAdmin && <Button icon={UserPlus} onClick={() => abrir({})}>Nuevo empleado</Button>}
      </div>
      <TarjetaGrafica titulo="Empleados" sub="Ficha, sueldo y comisión">
        {!empleados ? <div className={styles.cargando}><Spinner size={18} /> Cargando…</div> : (
          <DataTable
            rows={empleados}
            empty="Aún no hay empleados"
            columns={[
              { key: "nombres", label: "Nombre", render: (e) => <strong>{e.nombres}</strong> },
              { key: "dni", label: "DNI", width: "110px" },
              { key: "cargo", label: "Cargo", width: "160px" },
              { key: "sueldoBase", label: "Sueldo", align: "right", width: "120px", render: (e) => soles(e.sueldoBase) },
              { key: "comisionPorcentaje", label: "Comisión", align: "right", width: "100px", render: (e) => `${e.comisionPorcentaje} %` },
              { key: "activo", label: "Estado", width: "110px", render: (e) => (e.activo ? "Activo" : "Inactivo") },
              { key: "acciones", label: "", width: "110px", render: (e) => esAdmin && <Button variant="ghost" size="sm" onClick={() => abrir(e)}>Editar</Button> },
            ]}
          />
        )}
      </TarjetaGrafica>

      <Drawer
        open={!!editar}
        onClose={() => setEditar(null)}
        eyebrow="Recursos humanos"
        title={editar?.id ? `Editar ${editar.nombres}` : "Nuevo empleado"}
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditar(null)}>Cancelar</Button>
            <Button icon={Save} loading={guardando} onClick={guardar} disabled={!esAdmin}>Guardar</Button>
          </>
        }
      >
        <div style={{ display: "grid", gap: "0.8rem" }}>
          <Field label="Nombres y apellidos" value={form.nombres} onChange={(e) => set("nombres", e.target.value)} required disabled={!esAdmin} />
          <div className={styles.grid2}>
            <Field label="DNI" value={form.dni} maxLength={8} onChange={(e) => set("dni", e.target.value)} required disabled={!esAdmin} />
            <Field label="Cargo" value={form.cargo || ""} onChange={(e) => set("cargo", e.target.value)} disabled={!esAdmin} />
          </div>
          <div className={styles.grid2}>
            <Field label="Sueldo base (S/)" type="number" step="any" value={form.sueldoBase} onChange={(e) => set("sueldoBase", e.target.value)} required disabled={!esAdmin} />
            <Field label="Asignación fija (S/)" type="number" step="any" value={form.asignacion} onChange={(e) => set("asignacion", e.target.value)} disabled={!esAdmin} />
          </div>
          <div className={styles.grid2}>
            <Field label="Fecha de ingreso" type="date" value={form.fechaIngreso} onChange={(e) => set("fechaIngreso", e.target.value)} required disabled={!esAdmin} />
            <Field label="Comisión sobre lo cobrado (%)" type="number" step="any" value={form.comisionPorcentaje} onChange={(e) => set("comisionPorcentaje", e.target.value)} disabled={!esAdmin} />
          </div>
          {editar?.id && (
            <label style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
              <input type="checkbox" checked={form.activo} disabled={!esAdmin} onChange={(e) => set("activo", e.target.checked)} /> Activo
            </label>
          )}
          {error && <div className={styles.error}>{error}</div>}
        </div>
      </Drawer>
    </>
  );
}

function Configuracion({ esAdmin, notify }) {
  const [config, setConfig] = useState(null);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    getConfigRRHH().then((c) => setConfig({ ...c, diasLaborables: c.diasLaborables.split(",") })).catch(() => notify("No se pudo cargar la configuración", "error"));
  }, [notify]);

  if (!config) return <div className={styles.cargando}><Spinner size={18} /> Cargando…</div>;
  const set = (k, v) => setConfig((c) => ({ ...c, [k]: v }));
  const toggleDia = (d) => set("diasLaborables", config.diasLaborables.includes(d) ? config.diasLaborables.filter((x) => x !== d) : [...config.diasLaborables, d]);

  const guardar = async () => {
    setGuardando(true);
    try {
      const c = await guardarConfigRRHH({
        horaEntrada: config.horaEntrada,
        horaSalida: config.horaSalida,
        toleranciaMinutos: Number(config.toleranciaMinutos),
        diasLaborables: config.diasLaborables,
      });
      setConfig({ ...c, diasLaborables: c.diasLaborables.split(",") });
      notify("Configuración guardada", "success");
    } catch (err) {
      notify(err.response?.data?.message || "No se pudo guardar", "error");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <TarjetaGrafica titulo="Reglas de asistencia" sub={esAdmin ? "Los cambios aplican a los cálculos desde ahora" : "Solo el administrador puede editarlas"}>
      <div style={{ display: "grid", gap: "0.9rem", maxWidth: 520 }}>
        <div className={styles.grid2}>
          <Field label="Hora de entrada" type="time" value={config.horaEntrada} onChange={(e) => set("horaEntrada", e.target.value)} disabled={!esAdmin} />
          <Field label="Hora de salida" type="time" value={config.horaSalida} onChange={(e) => set("horaSalida", e.target.value)} disabled={!esAdmin} />
        </div>
        <Field label="Tolerancia (minutos)" type="number" min="0" max="120" value={config.toleranciaMinutos} onChange={(e) => set("toleranciaMinutos", e.target.value)} disabled={!esAdmin} />
        <div>
          <span className={styles.etiqueta}>Días laborables</span>
          <div className={styles.dias}>
            {DIAS.map(([d, label]) => (
              <label key={d} className={`${styles.dia} ${config.diasLaborables.includes(d) ? styles.diaActivo : ""}`}>
                <input type="checkbox" hidden checked={config.diasLaborables.includes(d)} disabled={!esAdmin} onChange={() => toggleDia(d)} />
                {label}
              </label>
            ))}
          </div>
        </div>
        {esAdmin && <div><Button icon={Save} loading={guardando} onClick={guardar}>Guardar reglas</Button></div>}
      </div>
    </TarjetaGrafica>
  );
}
