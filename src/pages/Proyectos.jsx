import { useEffect, useState, useCallback } from "react";
import { X, Briefcase, ClipboardList, Boxes, Plus, Calculator, ListChecks } from "lucide-react";
import useAuth from "../auth/useAuth";
import { getProyectos, getProyecto, actualizarProyecto, getProyectosExternos, crearProyecto } from "../api/proyectos";
import { getUsuarios } from "../api/usuarios";
import { getClientes } from "../api/clientes";
import PresupuestoProyectoModal from "./PresupuestoProyectoModal";
import CatalogoPartidasModal from "./CatalogoPartidasModal";
import Ayuda from "../components/ayuda/Ayuda";
import styles from "./proyectos.module.scss";
import DataTable from "../components/ui/DataTable";

const ESTADO_LABEL = {
  PLANIFICACION: "Planificación",
  EN_CURSO: "En curso",
  PAUSADO: "Pausado",
  COMPLETADO: "Completado",
  CANCELADO: "Cancelado",
};
const ESTADO_BADGE = {
  PLANIFICACION: styles.badgePlanificacion,
  EN_CURSO: styles.badgeEnCurso,
  PAUSADO: styles.badgePausado,
  COMPLETADO: styles.badgeCompletado,
  CANCELADO: styles.badgeCancelado,
};
// seguimiento-actividades guarda el estado como el texto en español tal cual
// (no un código), así que el badge de esa pestaña se busca por texto.
const ESTADO_BADGE_POR_TEXTO = {
  "Planificación": styles.badgePlanificacion,
  "En Curso": styles.badgeEnCurso,
  "Pausado": styles.badgePausado,
  "Completado": styles.badgeCompletado,
  "Cancelado": styles.badgeCancelado,
};

const fmtMoney = (n) =>
  `S/ ${Number(n || 0).toLocaleString("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const fmtFecha = (iso) => {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("es-PE", { day: "2-digit", month: "short", year: "numeric" });
};

/* ── Modal de detalle: responsables, comparación proyectado/asignado, y qué salió del Almacén ── */
function ProyectoDetalleModal({ proyectoId, isAdmin, puedePresupuestar, usuarios, onClose, onActualizado }) {
  const [proyecto, setProyecto] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [form, setForm] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [verPresupuesto, setVerPresupuesto] = useState(false);

  useEffect(() => {
    let activo = true;
    getProyecto(proyectoId)
      .then((data) => {
        if (!activo) return;
        setProyecto(data);
        setForm({
          estado: data.estado,
          gerenteResponsableId: data.gerenteResponsableId ?? "",
          jefeResponsableId: data.jefeResponsableId ?? "",
        });
      })
      .finally(() => activo && setCargando(false));
    return () => { activo = false; };
  }, [proyectoId]);

  const handleGuardar = async () => {
    setGuardando(true);
    try {
      const actualizado = await actualizarProyecto(proyectoId, {
        estado: form.estado,
        gerenteResponsableId: form.gerenteResponsableId || null,
        jefeResponsableId: form.jefeResponsableId || null,
      });
      setProyecto((p) => ({ ...p, ...actualizado }));
      onActualizado?.();
    } finally {
      setGuardando(false);
    }
  };

  const staff = usuarios.filter((u) => u.role !== "CLIENTE");

  return (
    <div className={styles.wizardOverlay} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`${styles.wizardCard} ${styles.wizardAncho}`}>
        <div className={styles.wizardHeader}>
          <div>
            <h3>{proyecto?.nombre || "Cargando…"}</h3>
            {proyecto && (
              <p className={styles.wizardSubtitle}>
                {ESTADO_LABEL[proyecto.estado]} · Cliente: {proyecto.cliente?.nombreComercial}
              </p>
            )}
          </div>
          <button className={styles.btnClose} onClick={onClose}><X size={18} /></button>
        </div>

        <div className={styles.detalleBody}>
          {cargando || !proyecto ? (
            <p className={styles.empty}>Cargando proyecto…</p>
          ) : (
            <>
              <div className={styles.resumenGrid}>
                <div className={styles.resumenItem}>
                  <span>Proyectado</span>
                  <span>{fmtMoney(proyecto.presupuestoEstimado)}</span>
                </div>
                <div className={styles.resumenItem}>
                  <span>Asignado (Almacén)</span>
                  <span className={proyecto.asignado > proyecto.presupuestoEstimado ? styles.montoAlerta : styles.montoOk}>
                    {fmtMoney(proyecto.asignado)}
                  </span>
                </div>
                <div className={styles.resumenItem}>
                  <span>Diferencia</span>
                  <span>{fmtMoney(proyecto.presupuestoEstimado - proyecto.asignado)}</span>
                </div>
                <div className={styles.resumenItem}>
                  <span>Vigencia</span>
                  <span className={styles.textoBase}>{fmtFecha(proyecto.fechaInicio)} → {fmtFecha(proyecto.fechaFin)}</span>
                </div>
              </div>

              {isAdmin ? (
                <div className={styles.formRow}>
                  <div className={styles.formField}>
                    <label>Estado</label>
                    <select value={form.estado} onChange={(e) => setForm((f) => ({ ...f, estado: e.target.value }))}>
                      {Object.entries(ESTADO_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </select>
                  </div>
                  <div className={styles.formField}>
                    <label>Gerente responsable</label>
                    <select value={form.gerenteResponsableId} onChange={(e) => setForm((f) => ({ ...f, gerenteResponsableId: e.target.value }))}>
                      <option value="">Sin asignar</option>
                      {staff.map((u) => <option key={u.id} value={u.id}>{u.nombre}</option>)}
                    </select>
                  </div>
                  <div className={styles.formField}>
                    <label>Jefe responsable</label>
                    <select value={form.jefeResponsableId} onChange={(e) => setForm((f) => ({ ...f, jefeResponsableId: e.target.value }))}>
                      <option value="">Sin asignar</option>
                      {staff.map((u) => <option key={u.id} value={u.id}>{u.nombre}</option>)}
                    </select>
                  </div>
                </div>
              ) : (
                <div className={styles.formRow}>
                  <div className={styles.formField}>
                    <label>Gerente responsable</label>
                    <p>{proyecto.gerenteResponsable?.nombre || "Sin asignar"}</p>
                  </div>
                  <div className={styles.formField}>
                    <label>Jefe responsable</label>
                    <p>{proyecto.jefeResponsable?.nombre || "Sin asignar"}</p>
                  </div>
                </div>
              )}

              <div>
                <p className={styles.seccionTitulo}>Productos de Almacén asignados a este proyecto</p>
                {proyecto.movimientos?.length ? (
                  <table className={styles.miniTable}>
                    <thead>
                      <tr><th>Ítem</th><th>Cantidad</th><th>Monto</th><th>Fecha</th></tr>
                    </thead>
                    <tbody>
                      {proyecto.movimientos.map((m) => (
                        <tr key={m.id}>
                          <td><span className={styles.itemCode}>{m.item?.codigo}</span>{m.item?.nombre}</td>
                          <td>{m.cantidad} {m.item?.unidad}</td>
                          <td>{fmtMoney(m.precioTotal)}</td>
                          <td>{fmtFecha(m.fecha)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p className={styles.empty}>Todavía no se le ha asignado nada desde el Almacén.</p>
                )}
              </div>

              {/* Gasto real: facturas de proveedores vinculadas en Cuentas por pagar (sin IGV) */}
              {proyecto.gastoProveedores?.documentos.length > 0 && (
                <div>
                  <p className={styles.seccionTitulo}>
                    Gasto en proveedores (sin IGV): {fmtMoney(proyecto.gastoProveedores.totalSinIgv)}
                  </p>
                  <table className={styles.miniTable}>
                    <thead>
                      <tr><th>Proveedor</th><th>Documento</th><th>Monto sin IGV</th><th>Fecha</th></tr>
                    </thead>
                    <tbody>
                      {proyecto.gastoProveedores.documentos.map((d) => (
                        <tr key={d.id}>
                          <td>{d.proveedor}</td>
                          <td>{d.documento}</td>
                          <td>{fmtMoney(d.valorVentaSoles)}{d.moneda === "USD" ? ` (US$ ${d.valorVenta.toFixed(2)})` : ""}</td>
                          <td>{d.fecha.split("-").reverse().join("/")}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>

        {proyecto && (
          <div className={styles.wizardActions}>
            <button className={`${styles.btnOutline} ${styles.mrAuto}`} onClick={() => setVerPresupuesto(true)}>
              <Calculator size={16} /> Presupuesto
            </button>
            {isAdmin && (
              <>
                <button className={styles.btnOutline} onClick={onClose}>Cerrar</button>
                <button className={styles.btnPrimary} onClick={handleGuardar} disabled={guardando}>
                  {guardando ? "Guardando…" : "Guardar cambios"}
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {verPresupuesto && (
        <PresupuestoProyectoModal
          proyectoId={proyectoId}
          puedeEditar={puedePresupuestar}
          onClose={() => setVerPresupuesto(false)}
        />
      )}
    </div>
  );
}

/* ── Pestaña: proyectos del ERP (nacidos de una cotización, o con stub) ──── */
function TablaProyectosErp({ proyectos, loading, onAbrir }) {
  const [busqueda, setBusqueda] = useState("");
  const [estadoFiltro, setEstadoFiltro] = useState("");
  const q = busqueda.trim().toLowerCase();
  const filas = proyectos.filter((p) => {
    const texto = `${p.cotizacion?.numero ?? ""} ${p.cliente?.nombreComercial ?? ""} ${p.jefeResponsable?.nombre ?? ""}`.toLowerCase();
    return (!q || texto.includes(q)) && (!estadoFiltro || p.estado === estadoFiltro);
  });
  return (
    <DataTable
      rows={filas}
      search={{ value: busqueda, onChange: setBusqueda, placeholder: "Buscar cotización, cliente o jefe…" }}
      filters={[{
        label: "Estado", value: estadoFiltro, onChange: setEstadoFiltro,
        options: [{ value: "", label: "Todos los estados" }, ...Object.entries(ESTADO_LABEL).map(([v, l]) => ({ value: v, label: l }))],
      }]}
      empty={loading ? "Cargando…" : proyectos.length === 0 ? "Todavía no hay proyectos — se crean solos al aprobar una cotización." : "Sin resultados para los filtros aplicados"}
      onRowClick={(p) => onAbrir(p.id)}
      columns={[
        {
          key: "cotizacion", label: "Cotización", width: "150px",
          render: (p) => p.cotizacion?.numero || <span className={styles.sinAsignar}>Seguimiento de Actividades</span>,
        },
        { key: "cliente", label: "Cliente", render: (p) => p.cliente?.nombreComercial || "—" },
        {
          key: "estado", label: "Estado", width: "130px",
          render: (p) => <span className={`${styles.badgeEstado} ${ESTADO_BADGE[p.estado]}`}>{ESTADO_LABEL[p.estado]}</span>,
        },
        {
          key: "jefe", label: "Jefe responsable", width: "170px",
          render: (p) => p.jefeResponsable?.nombre || <span className={styles.sinAsignar}>Sin asignar</span>,
        },
        { key: "proyectado", label: "Proyectado", align: "right", width: "120px", render: (p) => fmtMoney(p.presupuestoEstimado) },
        {
          key: "asignado", label: "Asignado", align: "right", width: "120px",
          render: (p) => <span className={p.asignado > p.presupuestoEstimado ? styles.montoAlerta : undefined}>{fmtMoney(p.asignado)}</span>,
        },
        { key: "fechas", label: "Fechas", width: "190px", render: (p) => `${fmtFecha(p.fechaInicio)} → ${fmtFecha(p.fechaFin)}` },
      ]}
    />
  );
}

/* ── Pestaña: proyectos que viven en seguimiento-actividades (solo lectura) ── */
function TablaProyectosExternos({ proyectos, loading, onAbrir }) {
  const [busqueda, setBusqueda] = useState("");
  const [estadoFiltro, setEstadoFiltro] = useState("");
  const q = busqueda.trim().toLowerCase();
  const filas = proyectos.filter((p) => {
    const texto = `${p.nombre ?? ""} ${p.jefeResponsable ?? ""}`.toLowerCase();
    return (!q || texto.includes(q)) && (!estadoFiltro || p.estado === estadoFiltro);
  });
  const estadosExternos = [...new Set(proyectos.map((p) => p.estado).filter(Boolean))].sort();
  return (
    <DataTable
      rows={filas}
      search={{ value: busqueda, onChange: setBusqueda, placeholder: "Buscar proyecto o jefe…" }}
      filters={[{
        label: "Estado", value: estadoFiltro, onChange: setEstadoFiltro,
        options: [{ value: "", label: "Todos los estados" }, ...estadosExternos.map((e) => ({ value: e, label: e }))],
      }]}
      empty={loading ? "Cargando…" : proyectos.length === 0 ? "No se encontraron proyectos en seguimiento-actividades." : "Sin resultados para los filtros aplicados"}
      onRowClick={(p) => p.proyectoInternoId && onAbrir(p.proyectoInternoId)}
      rowClassName={(p) => (p.proyectoInternoId ? styles.rowClickable : undefined)}
      columns={[
        { key: "nombre", label: "Proyecto", render: (p) => p.nombre },
        {
          key: "estado", label: "Estado", width: "130px",
          render: (p) => p.estado ? <span className={`${styles.badgeEstado} ${ESTADO_BADGE_POR_TEXTO[p.estado] || styles.badgeGrisExterno}`}>{p.estado}</span> : "—",
        },
        {
          key: "jefe", label: "Jefe responsable", width: "170px",
          render: (p) => p.jefeResponsable || <span className={styles.sinAsignar}>Sin asignar</span>,
        },
        { key: "proyectado", label: "Proyectado", align: "right", width: "120px", render: (p) => fmtMoney(p.presupuestoEstimado) },
        { key: "ejecutado", label: "Ejecutado", align: "right", width: "120px", render: (p) => fmtMoney(p.presupuestoEjecutado) },
        {
          key: "almacen", label: "En Almacén", width: "170px",
          render: (p) => p.proyectoInternoId
            ? <span className={styles.badgeEnAlmacen}>{fmtMoney(p.asignado)} asignado</span>
            : <span className={styles.sinAsignar}>Sin movimientos todavía</span>,
        },
      ]}
    />
  );
}

/* ── Modal: crear un Proyecto a mano, sin depender de una cotización ─────── */
function ProyectoFormModal({ clientes, onSave, onCancel }) {
  const [nombre, setNombre] = useState("");
  const [clienteId, setClienteId] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [presupuestoEstimado, setPresupuestoEstimado] = useState("");
  const [fechaInicio, setFechaInicio] = useState("");
  const [fechaFin, setFechaFin] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!nombre.trim()) {
      setError("El nombre del proyecto es obligatorio.");
      return;
    }
    setSaving(true);
    try {
      await onSave({
        nombre: nombre.trim(),
        clienteId: clienteId || undefined,
        descripcion: descripcion.trim() || undefined,
        presupuestoEstimado: presupuestoEstimado !== "" ? Number(presupuestoEstimado) : undefined,
        fechaInicio: fechaInicio || undefined,
        fechaFin: fechaFin || undefined,
      });
    } catch (err) {
      setError(err.response?.data?.message ?? "Error al crear el proyecto");
      setSaving(false);
    }
  };

  return (
    <div className={styles.wizardOverlay} onClick={(e) => e.target === e.currentTarget && onCancel()}>
      <div className={`${styles.wizardCard} ${styles.wizardEstrecho}`}>
        <div className={styles.wizardHeader}>
          <h3>Nuevo proyecto</h3>
          <button className={styles.btnClose} onClick={onCancel}><X size={18} /></button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className={styles.detalleBody}>
            {error && <p className={styles.formError}>{error}</p>}

            <div className={styles.formField}>
              <label>Nombre</label>
              <input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej. Campaña Navidad 2026" autoFocus />
            </div>

            <div className={styles.formField}>
              <label>Cliente (opcional)</label>
              <select value={clienteId} onChange={(e) => setClienteId(e.target.value)}>
                <option value="">Sin cliente asociado</option>
                {clientes.map((c) => (
                  <option key={c.id} value={c.id}>{c.nombreComercial}</option>
                ))}
              </select>
            </div>

            <div className={styles.formField}>
              <label>Descripción (opcional)</label>
              <textarea rows={2} value={descripcion} onChange={(e) => setDescripcion(e.target.value)} placeholder="De qué trata el proyecto" />
            </div>

            <div className={styles.formRow}>
              <div className={styles.formField}>
                <label>Presupuesto estimado (opcional)</label>
                <input type="number" min="0" step="0.01" value={presupuestoEstimado} onChange={(e) => setPresupuestoEstimado(e.target.value)} placeholder="0.00" />
              </div>
            </div>

            <div className={styles.formRow}>
              <div className={styles.formField}>
                <label>Fecha inicio (opcional)</label>
                <input type="date" value={fechaInicio} onChange={(e) => setFechaInicio(e.target.value)} />
              </div>
              <div className={styles.formField}>
                <label>Fecha fin (opcional)</label>
                <input type="date" value={fechaFin} onChange={(e) => setFechaFin(e.target.value)} />
              </div>
            </div>
          </div>

          <div className={styles.wizardActions}>
            <button type="button" className={styles.btnOutline} onClick={onCancel}>Cancelar</button>
            <button type="submit" className={styles.btnPrimary} disabled={saving}>
              {saving ? "Creando…" : "Crear proyecto"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function Proyectos() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";
  const isVentas = user?.role === "VENTAS";
  const puedeCrear = isAdmin || isVentas || user?.role === "CONTABLE";

  const [tab, setTab] = useState("erp");
  const [proyectos, setProyectos] = useState([]);
  const [externos, setExternos] = useState([]);
  const [loadingErp, setLoadingErp] = useState(true);
  const [loadingExternos, setLoadingExternos] = useState(false);
  const [usuarios, setUsuarios] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [detalleId, setDetalleId] = useState(null);
  const [showNuevo, setShowNuevo] = useState(false);
  const [showCatalogo, setShowCatalogo] = useState(false);

  const cargarErp = useCallback(async () => {
    setLoadingErp(true);
    try {
      const data = await getProyectos();
      setProyectos(Array.isArray(data) ? data : []);
    } finally {
      setLoadingErp(false);
    }
  }, []);

  const cargarExternos = useCallback(async () => {
    setLoadingExternos(true);
    try {
      const data = await getProyectosExternos();
      setExternos(Array.isArray(data) ? data : []);
    } catch {
      setExternos([]);
    } finally {
      setLoadingExternos(false);
    }
  }, []);

  useEffect(() => { cargarErp(); }, [cargarErp]);

  // La pestaña de seguimiento-actividades se carga recién al abrirla la
  // primera vez, para no pagar el viaje a Firestore si nadie la mira.
  useEffect(() => {
    if (tab === "externos" && externos.length === 0 && !loadingExternos) cargarExternos();
  }, [tab, externos.length, loadingExternos, cargarExternos]);

  useEffect(() => {
    if (!isAdmin) return;
    getUsuarios().then(setUsuarios).catch(() => {});
  }, [isAdmin]);

  useEffect(() => {
    if (!puedeCrear) return;
    getClientes().then(setClientes).catch(() => {});
  }, [puedeCrear]);

  const handleCrearProyecto = async (payload) => {
    await crearProyecto(payload);
    setShowNuevo(false);
    cargarErp();
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}><Briefcase size={26} style={{ verticalAlign: "-4px", marginRight: 8 }} />Proyectos<Ayuda pantalla="proyectos" /></h1>
          <p className={styles.subtitle}>Se crean en cualquier momento, a la par de las cotizaciones — Almacén va sumando lo que les asigna.</p>
        </div>
        {puedeCrear && (
          <div className={styles.headerActions}>
            {isAdmin && (
              <button className={styles.btnOutline} onClick={() => setShowCatalogo(true)}>
                <ListChecks size={16} /> Catálogo de presupuesto
              </button>
            )}
            <button className={styles.btnPrimary} onClick={() => setShowNuevo(true)}>
              <Plus size={16} /> Nuevo proyecto
            </button>
          </div>
        )}
      </div>

      <div className={styles.tabs}>
        <button className={`${styles.tab} ${tab === "erp" ? styles.tabActive : ""}`} onClick={() => setTab("erp")}>
          <ClipboardList size={15} /> Proyectos del ERP
        </button>
        <button className={`${styles.tab} ${tab === "externos" ? styles.tabActive : ""}`} onClick={() => setTab("externos")}>
          <Boxes size={15} /> Seguimiento de Actividades
        </button>
      </div>

      {tab === "erp" ? (
        <TablaProyectosErp proyectos={proyectos} loading={loadingErp} onAbrir={setDetalleId} />
      ) : (
        <TablaProyectosExternos proyectos={externos} loading={loadingExternos} onAbrir={setDetalleId} />
      )}

      {detalleId && (
        <ProyectoDetalleModal
          proyectoId={detalleId}
          isAdmin={isAdmin}
          puedePresupuestar={puedeCrear}
          usuarios={usuarios}
          onClose={() => setDetalleId(null)}
          onActualizado={() => { cargarErp(); cargarExternos(); }}
        />
      )}

      {showCatalogo && <CatalogoPartidasModal onClose={() => setShowCatalogo(false)} />}

      {showNuevo && (
        <ProyectoFormModal
          clientes={clientes}
          onSave={handleCrearProyecto}
          onCancel={() => setShowNuevo(false)}
        />
      )}
    </div>
  );
}
