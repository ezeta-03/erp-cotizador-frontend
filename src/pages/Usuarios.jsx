import { useEffect, useState } from "react";
import { LayoutGrid, List, Plus, History, X, ToggleRight } from "lucide-react";
import useAuth from "../auth/useAuth";
import {
  getUsuarios,
  createUsuario,
  updateUsuario,
  cambiarEstadoUsuario,
  reinvitarUsuario,
  getUsuarioLog,
} from "../api/usuarios";
import Ayuda from "../components/ayuda/Ayuda";
import styles from "./usuarios.module.scss";
import DataTable, { TableToolbar } from "../components/ui/DataTable";
import dt from "../components/ui/DataTable.module.scss";
import UsuarioFormModal from "./UsuarioFormModal";
import ModulosRolModal from "./ModulosRolModal";

const EVENTO_LABEL = {
  INVITADO:      { label: "Invitado",        bg: "var(--badge-blue-bg)", color: "var(--badge-blue-text)" },
  REINVITADO:    { label: "Re-invitado",     bg: "var(--badge-yellow-bg)", color: "var(--badge-yellow-text)" },
  ACTIVADO:      { label: "Cuenta activada", bg: "var(--badge-green-bg)", color: "var(--badge-green-text)" },
  DESACTIVADO:   { label: "Desactivado",     bg: "var(--badge-red-bg)", color: "var(--badge-red-text)" },
  ACTIVADO_ADMIN:{ label: "Activado (admin)",bg: "var(--badge-green-bg)", color: "var(--badge-green-text)" },
};

function RolBadge({ role }) {
  return (
    <span className={styles.roleBadge} data-role={role}>
      {role}
    </span>
  );
}

function EstadoBadge({ activo }) {
  if (activo) return <span className={styles.badgeActivo}>Activo</span>;
  return <span className={styles.badgeInactivo}>Inactivo</span>;
}

function Toggle({ checked, onChange }) {
  return (
    <label className={`${styles.toggle} ${checked ? styles.toggleOn : ""}`}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className={styles.toggleTrack}>
        <span className={styles.toggleThumb} />
      </span>
    </label>
  );
}

export default function Usuarios() {
  const { user } = useAuth();
  const [usuarios, setUsuarios] = useState([]);
  const [vista, setVista] = useState("tabla");
  const [form, setForm] = useState({ nombre: "", email: "", password: "", role: "VENTAS", marca: "ZAAZMAGO" });
  const [editId, setEditId] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [logUsuario, setLogUsuario] = useState(null);
  const [logEntradas, setLogEntradas] = useState([]);
  const [loadingLog, setLoadingLog] = useState(false);
  const [showModulos, setShowModulos] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [rolFiltro, setRolFiltro] = useState("TODOS");
  const [estadoFiltro, setEstadoFiltro] = useState("TODOS");

  const usuariosFiltrados = usuarios.filter((u) => {
    const q = busqueda.trim().toLowerCase();
    const matchTexto = !q || `${u.nombre ?? ""} ${u.email ?? ""}`.toLowerCase().includes(q);
    const matchRol = rolFiltro === "TODOS" || u.role === rolFiltro;
    const matchEstado = estadoFiltro === "TODOS" || (estadoFiltro === "ACTIVO" ? u.activo : !u.activo);
    return matchTexto && matchRol && matchEstado;
  });

  const searchProps = { value: busqueda, onChange: setBusqueda, placeholder: "Buscar por nombre o email…" };
  const filterProps = [
    {
      label: "Rol", value: rolFiltro, onChange: setRolFiltro,
      options: [
        { value: "TODOS", label: "Todos los roles" },
        { value: "ADMIN", label: "Administrador" },
        { value: "VENTAS", label: "Ventas" },
        { value: "CONTABLE", label: "Contabilidad" },
      ],
    },
    {
      label: "Estado", value: estadoFiltro, onChange: setEstadoFiltro,
      options: [
        { value: "TODOS", label: "Todos los estados" },
        { value: "ACTIVO", label: "Activos" },
        { value: "INACTIVO", label: "Inactivos" },
      ],
    },
  ];

  const cargarUsuarios = async () => {
    try {
      const data = await getUsuarios();
      setUsuarios(data);
    } catch (error) {
      console.error("Error cargando usuarios", error);
      setUsuarios([]);
    }
  };

  useEffect(() => { cargarUsuarios(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = { nombre: form.nombre, email: form.email, role: form.role, marca: form.marca };
    try {
      if (editId) {
        if (form.password) payload.password = form.password;
        await updateUsuario(editId, payload);
      } else {
        const creado = await createUsuario(payload);
        if (creado.correoEnviado === false) {
          alert("El usuario se creó, pero el correo de invitación no se pudo enviar. Usa «Reinvitar» en unos minutos.");
        }
      }
    } catch (err) {
      // Ej. "Ya existe un usuario con ese email": se avisa y el modal queda abierto.
      alert(err.response?.data?.message ?? "No se pudo guardar el usuario");
      return;
    }
    setForm({ nombre: "", email: "", password: "", role: "VENTAS", marca: "ZAAZMAGO" });
    setEditId(null);
    setShowModal(false);
    cargarUsuarios();
  };

  const handleEdit = (u) => {
    setForm({ nombre: u.nombre, email: u.email, password: "", role: u.role, marca: u.marca ?? "ZAAZMAGO" });
    setEditId(u.id);
    setShowModal(true);
  };

  const handleToggleEstado = async (u, nuevoEstado) => {
    const accion = nuevoEstado ? "activar" : "desactivar";
    if (!confirm(`¿Seguro que quieres ${accion} a ${u.nombre}?`)) return;
    await cambiarEstadoUsuario(u.id, nuevoEstado);
    cargarUsuarios();
  };

  const handleReinvitar = async (u) => {
    const email = prompt(`Reinvitar a ${u.nombre}. Email:`, u.email || "");
    if (!email) return;
    try {
      await reinvitarUsuario(u.id, email);
      alert("Invitación reenviada correctamente");
    } catch (err) {
      alert(err.response?.data?.message ?? "No se pudo reenviar la invitación");
    }
  };

  const handleVerLog = async (u) => {
    setLogUsuario(u);
    setLoadingLog(true);
    setLogEntradas([]);
    try {
      const data = await getUsuarioLog(u.id);
      setLogEntradas(data);
    } catch {
      setLogEntradas([]);
    } finally {
      setLoadingLog(false);
    }
  };

  if (user.role !== "ADMIN") return <p>No autorizado</p>;

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Usuarios<Ayuda pantalla="usuarios" /></h1>
          <p className={styles.subtitle}>Gestión de accesos y roles del sistema</p>
        </div>
        <div className={styles.headerActions}>
          <button className={styles.btnOutline} onClick={() => setShowModulos(true)} title="Qué módulos ve cada rol">
            <ToggleRight size={18} /> Módulos por rol
          </button>
          <button
            className={styles.btnOutline}
            onClick={() => setVista(vista === "cards" ? "tabla" : "cards")}
            title={vista === "cards" ? "Ver como tabla" : "Ver como tarjetas"}
          >
            {vista === "cards" ? <List size={18} /> : <LayoutGrid size={18} />}
            {vista === "cards" ? "Tabla" : "Tarjetas"}
          </button>
          <button className={styles.btnPrimary} onClick={() => { setEditId(null); setForm({ nombre: "", email: "", password: "", role: "VENTAS", marca: "ZAAZMAGO" }); setShowModal(true); }}>
            <Plus size={18} /> Invitar usuario
          </button>
        </div>
      </div>

      {/* ── Vista tarjetas ── */}
      {vista === "cards" && (
        <>
        <div className={styles.toolbarWrap}>
          <TableToolbar search={searchProps} filters={filterProps} />
        </div>
        <div className={styles.lista}>
          {usuariosFiltrados.map((u) => (
            <div key={u.id} className={styles.card}>
              <div className={styles.cardHeader}>
                <span className={styles.nombre}>{u.nombre}</span>
                <EstadoBadge activo={u.activo} />
              </div>
              <div className={styles.cardBody}>
                <p className={styles.email}>{u.email}</p>
                <p className={styles.role}><RolBadge role={u.role} /></p>
              </div>
              <div className={styles.cardActions}>
                {u.activo && (
                  <button className={styles.btnOutline} onClick={() => handleEdit(u)}>Editar</button>
                )}
                {!u.activo && (
                  <button className={styles.btnOutline} onClick={() => handleReinvitar(u)}>Reinvitar</button>
                )}
                <button className={styles.btnOutline} onClick={() => handleVerLog(u)} title="Ver historial">
                  <History size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
        </>
      )}

      {/* ── Vista tabla ── */}
      {vista === "tabla" && (
        <DataTable
          rows={usuariosFiltrados}
          search={searchProps}
          filters={filterProps}
          empty={busqueda || rolFiltro !== "TODOS" || estadoFiltro !== "TODOS" ? "Sin resultados para los filtros aplicados" : "Sin usuarios"}
          columns={[
            {
              key: "nombre", label: "Nombre",
              render: (u) => (
                <>
                  <div>{u.nombre}</div>
                  <div className={dt.sub}>{u.email}</div>
                </>
              ),
            },
            { key: "role", label: "Rol", width: "150px", render: (u) => <RolBadge role={u.role} /> },
            {
              key: "activo", label: "Activo", width: "96px",
              render: (u) => (
                <Toggle checked={u.activo} onChange={(val) => handleToggleEstado(u, val)} />
              ),
            },
            {
              key: "acciones", label: "Acciones", width: "180px",
              render: (u) => (
                <div className={dt.actions}>
                  {u.activo && (
                    <button className={dt.actBtn} onClick={() => handleEdit(u)}>Editar</button>
                  )}
                  {!u.activo && (
                    <button className={dt.actBtn} onClick={() => handleReinvitar(u)}>Reinvitar</button>
                  )}
                  <button className={dt.actBtn} onClick={() => handleVerLog(u)} title="Ver historial de actividad">
                    <History size={14} />
                  </button>
                </div>
              ),
            },
          ]}
        />
      )}

      {showModal && (
        <UsuarioFormModal
          form={form}
          setForm={setForm}
          editId={editId}
          onSubmit={handleSubmit}
          onCancel={() => { setShowModal(false); setEditId(null); }}
        />
      )}

      {/* ── Modal historial de usuario ── */}
      {logUsuario && (
        <div className={styles.logOverlay}>
          <div className={styles.logModal}>
            <div className={styles.logHead}>
              <div>
                <p className={styles.logTitulo}>
                  Historial — {logUsuario.nombre}
                </p>
                <p className={styles.logEmail}>{logUsuario.email}</p>
              </div>
              <button
                onClick={() => setLogUsuario(null)}
                className={styles.logClose}
              >
                <X size={18} />
              </button>
            </div>
            <div className={styles.logBody}>
              {loadingLog ? (
                <p className={styles.logVacio}>Cargando...</p>
              ) : logEntradas.length === 0 ? (
                <p className={styles.logVacio}>Sin actividad registrada aún.</p>
              ) : (
                <div className={styles.logLista}>
                  {logEntradas.map((e) => {
                    const ev = EVENTO_LABEL[e.evento] || { label: e.evento, bg: "var(--badge-gray-bg)", color: "var(--color-text2)" };
                    return (
                      <div key={e.id} className={styles.logItem}>
                        <span className={styles.logEvento} style={{ background: ev.bg, color: ev.color }}>
                          {ev.label}
                        </span>
                        <div className={styles.logTexto}>
                          {e.realizadoPor && (
                            <p className={styles.logPor}>
                              por {e.realizadoPor.nombre}
                            </p>
                          )}
                          <p className={styles.logFecha}>
                            {new Date(e.createdAt).toLocaleDateString("es-PE", { day: "2-digit", month: "short", year: "numeric" })}
                            {" · "}
                            {new Date(e.createdAt).toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" })}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {showModulos && <ModulosRolModal onClose={() => setShowModulos(false)} />}
    </div>
  );
}
