import { useEffect, useState, useCallback } from "react";
import { LayoutGrid, List, Plus, Activity } from "lucide-react";
import useAuth from "../auth/useAuth";
import {
  getClientes,
  createCliente,
  updateCliente,
  cambiarEstadoCliente,
  invitarCliente,
  getActividadClientes,
} from "../api/clientes";
import Ayuda from "../components/ayuda/Ayuda";
import styles from "./clientes.module.scss";
import DataTable, { TableToolbar } from "../components/ui/DataTable";
import dt from "../components/ui/DataTable.module.scss";
import ClienteFormModal from "./ClienteFormModal";
import ActividadClienteModal from "./ActividadClienteModal";

function EstadoUsuarioBadge({ usuario }) {
  if (!usuario) {
    return (
      <span className={styles.badgeInactivo}>
        Sin cuenta
      </span>
    );
  }
  if (usuario.activo) {
    return (
      <span className={styles.badgeActivo}>
        Portal activo
      </span>
    );
  }
  return (
    <span className={styles.badgeInvitado}>
      Invitado
    </span>
  );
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

export default function Clientes() {
  const { user } = useAuth();
  const [clientes, setClientes] = useState([]);
  const [vista, setVista] = useState("tabla");
  const [form, setForm] = useState({
    nombreComercial: "",
    documento: "",
    nombreContacto: "",
    telefono: "",
    email: "",
    direccion: "",
    condicionPago: "CONTADO",
    diasCredito: "",
  });
  const [editId, setEditId] = useState(null);
  const [showFormModal, setShowFormModal] = useState(false);
  const [selectedCliente, setSelectedCliente] = useState(null);
  const [actividad, setActividad] = useState([]);
  const [invitandoId, setInvitandoId] = useState(null);
  const [busqueda, setBusqueda] = useState("");
  const [portalFiltro, setPortalFiltro] = useState("TODOS");
  const [estadoFiltro, setEstadoFiltro] = useState("TODOS");

  const clientesFiltrados = clientes.filter((c) => {
    const q = busqueda.trim().toLowerCase();
    const texto = `${c.nombreComercial ?? ""} ${c.documento ?? ""} ${c.nombreContacto ?? ""} ${c.email ?? ""}`.toLowerCase();
    const matchTexto = !q || texto.includes(q);
    const estadoPortal = !c.usuario ? "SIN_CUENTA" : c.usuario.activo ? "ACTIVO" : "INVITADO";
    const matchPortal = portalFiltro === "TODOS" || portalFiltro === estadoPortal;
    const activo = c.activo !== false;
    const matchEstado = estadoFiltro === "TODOS" || (estadoFiltro === "ACTIVO" ? activo : !activo);
    return matchTexto && matchPortal && matchEstado;
  });

  const searchProps = { value: busqueda, onChange: setBusqueda, placeholder: "Buscar empresa, RUC, contacto o email…" };
  const filterProps = [
    {
      label: "Portal", value: portalFiltro, onChange: setPortalFiltro,
      options: [
        { value: "TODOS", label: "Todos los portales" },
        { value: "ACTIVO", label: "Portal activo" },
        { value: "INVITADO", label: "Invitado" },
        { value: "SIN_CUENTA", label: "Sin cuenta" },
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

  const cargarClientes = useCallback(async () => {
    const data = await getClientes();
    setClientes(data);
  }, []);

  useEffect(() => { cargarClientes(); }, [cargarClientes]);

  const resetForm = () => {
    setForm({ nombreComercial: "", documento: "", nombreContacto: "", telefono: "", email: "", direccion: "", condicionPago: "CONTADO", diasCredito: "" });
    setEditId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const datos = { ...form, diasCredito: form.condicionPago === "CREDITO" ? Number(form.diasCredito) : null };
    try {
      if (editId) {
        await updateCliente(editId, datos);
      } else {
        await createCliente(datos);
      }
    } catch (err) {
      alert(err.response?.data?.message || "No se pudo guardar el cliente");
      return;
    }
    resetForm();
    setShowFormModal(false);
    cargarClientes();
  };

  const handleEdit = (c) => {
    setForm({
      nombreComercial: c.nombreComercial,
      documento: c.documento || "",
      nombreContacto: c.nombreContacto || "",
      telefono: c.telefono || "",
      email: c.email || "",
      direccion: c.direccion || "",
      condicionPago: c.condicionPago || "CONTADO",
      diasCredito: c.diasCredito ?? "",
    });
    setEditId(c.id);
    setShowFormModal(true);
  };

  const handleToggleEstado = async (c, nuevoEstado) => {
    const accion = nuevoEstado ? "activar" : "desactivar";
    if (!confirm(`¿Seguro que quieres ${accion} a ${c.nombreComercial}?`)) return;
    await cambiarEstadoCliente(c.id, nuevoEstado);
    cargarClientes();
  };

  const handleInvitar = async (c) => {
    const email = prompt(
      `${c.usuario ? "Reenviar invitación a" : "Invitar a"} ${c.nombreComercial}.\nEmail:`,
      c.email || ""
    );
    if (!email) return;
    setInvitandoId(c.id);
    try {
      await invitarCliente(c.id, email);
      alert("Invitación enviada correctamente");
      cargarClientes();
    } catch (error) {
      alert("Error: " + (error.response?.data?.message || error.message));
    } finally {
      setInvitandoId(null);
    }
  };

  const handleActividad = async (c) => {
    const data = await getActividadClientes({ clienteId: c.id });
    setActividad(data);
    setSelectedCliente(c);
  };

  const puedeGestionar = ["ADMIN", "VENTAS", "CONTABLE"].includes(user.role);
  const esAdmin = user.role === "ADMIN"; // activar/desactivar cliente sigue siendo solo ADMIN

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Clientes<Ayuda pantalla="clientes" /></h1>
          <p className={styles.subtitle}>Gestión y control de clientes</p>
        </div>
        <div className={styles.headerActions}>
          <button
            className={styles.btnOutline}
            onClick={() => setVista(vista === "cards" ? "tabla" : "cards")}
            title={vista === "cards" ? "Ver como tabla" : "Ver como tarjetas"}
          >
            {vista === "cards" ? <List size={18} /> : <LayoutGrid size={18} />}
            {vista === "cards" ? "Tabla" : "Tarjetas"}
          </button>
          {puedeGestionar && (
            <button className={styles.btnPrimary} onClick={() => { resetForm(); setShowFormModal(true); }}>
              <Plus size={18} /> Nuevo cliente
            </button>
          )}
        </div>
      </div>

      {/* ── Vista tarjetas ── */}
      {vista === "cards" && (
        <>
        <div className={styles.toolbarGap}>
          <TableToolbar search={searchProps} filters={filterProps} />
        </div>
        <div className={styles.lista}>
          {clientesFiltrados.filter((c) => c.activo !== false).map((c) => (
            <div key={c.id} className={styles.card}>
              <div className={styles.cardHeader}>
                <span className={styles.nombre}>{c.nombreComercial}</span>
                <EstadoUsuarioBadge usuario={c.usuario} />
              </div>
              <div className={styles.cardBody}>
                <p className={styles.documento}>{c.documento}</p>
                <p className={styles.contacto}>{c.nombreContacto}</p>
                <p className={styles.email}>{c.email}</p>
                <p className={styles.telefono}>{c.telefono}</p>
              </div>

              <div className={styles.cardActions}>
                <button
                  className={styles.btnOutline}
                  onClick={() => handleActividad(c)}
                >
                  <Activity size={15} /> Actividad
                </button>
                {puedeGestionar && (
                  <button
                    className={styles.btnOutline}
                    onClick={() => handleEdit(c)}
                  >
                    Editar
                  </button>
                )}
                {puedeGestionar && (!c.usuario || !c.usuario.activo) && (
                  <button
                    className={styles.btnOutline}
                    disabled={invitandoId === c.id}
                    onClick={() => handleInvitar(c)}
                  >
                    {c.usuario ? "Reinvitar" : "Invitar"}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
        </>
      )}

      {/* ── Vista tabla ── */}
      {vista === "tabla" && (
        <DataTable
          rows={clientesFiltrados}
          search={searchProps}
          filters={filterProps}
          empty={busqueda || portalFiltro !== "TODOS" || estadoFiltro !== "TODOS" ? "Sin resultados para los filtros aplicados" : "Sin clientes"}
          columns={[
            {
              key: "nombreComercial", label: "Empresa",
              render: (c) => (
                <>
                  <div>{c.nombreComercial}</div>
                  <div className={dt.sub}>{c.documento}</div>
                </>
              ),
            },
            {
              key: "nombreContacto", label: "Contacto",
              render: (c) => (
                <>
                  <div>{c.nombreContacto}</div>
                  <div className={dt.sub}>{c.email}</div>
                </>
              ),
            },
            { key: "portal", label: "Portal", width: "140px", render: (c) => <EstadoUsuarioBadge usuario={c.usuario} /> },
            {
              key: "activo", label: "Activo", width: "96px",
              render: (c) => esAdmin ? (
                <Toggle checked={c.activo !== false} onChange={(val) => handleToggleEstado(c, val)} />
              ) : null,
            },
            {
              key: "acciones", label: "Acciones", width: "300px",
              render: (c) => (
                <div className={dt.actions}>
                  <button className={dt.actBtn} onClick={() => handleActividad(c)}>
                    <Activity size={14} /> Actividad
                  </button>
                  {puedeGestionar && (
                    <button className={dt.actBtn} onClick={() => handleEdit(c)}>Editar</button>
                  )}
                  {puedeGestionar && (!c.usuario || !c.usuario.activo) && (
                    <button
                      className={dt.actBtn}
                      disabled={invitandoId === c.id}
                      onClick={() => handleInvitar(c)}
                    >
                      {c.usuario ? "Reinvitar" : "Invitar"}
                    </button>
                  )}
                </div>
              ),
            },
          ]}
        />
      )}

      {showFormModal && (
        <ClienteFormModal
          form={form}
          setForm={setForm}
          editId={editId}
          onSubmit={handleSubmit}
          onCancel={() => { setShowFormModal(false); resetForm(); }}
        />
      )}

      {selectedCliente && (
        <ActividadClienteModal
          cliente={selectedCliente}
          actividad={actividad}
          onClose={() => setSelectedCliente(null)}
        />
      )}
    </div>
  );
}
