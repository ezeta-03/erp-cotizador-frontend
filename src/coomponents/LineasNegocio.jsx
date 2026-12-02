import { useEffect, useState } from "react";
import { Eye, EyeOff, Pencil, Plus } from "lucide-react";
import { Badge, Button } from "../components/ui";
import DataTable from "../components/ui/DataTable";
import { getLineasNegocio, guardarLineaNegocio } from "../api/cuentas";
import Spinner from "./Spinner";
import styles from "../pages/cuentas.module.scss";


// Catálogo editable de líneas de negocio (pestaña de Cuentas por pagar). Cada
// proveedor reparte sus gastos entre ellas con porcentajes (en su ficha). No se
// borran: se desactivan, para no perder el reparto ya registrado.
export default function LineasNegocio({ showToast }) {
  const [lineas, setLineas] = useState(null);
  const [nombre, setNombre] = useState("");
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    getLineasNegocio().then(setLineas).catch(() => setLineas([]));
  }, []);

  const ejecutar = async (accion, exito) => {
    setOcupado(true);
    try {
      setLineas(await accion());
      showToast(exito, "success");
      return true;
    } catch (err) {
      showToast(err.response?.data?.message || "No se pudo guardar la línea de negocio");
      return false;
    } finally {
      setOcupado(false);
    }
  };

  const crear = async () => {
    const n = nombre.trim();
    if (await ejecutar(() => guardarLineaNegocio(null, { nombre: n }), `Línea ${n} creada`)) setNombre("");
  };
  const renombrar = (l) => {
    const n = prompt("Nuevo nombre:", l.nombre);
    if (n?.trim() && n.trim() !== l.nombre) ejecutar(() => guardarLineaNegocio(l.id, { nombre: n.trim() }), "Línea renombrada");
  };
  const alternar = (l) => ejecutar(() => guardarLineaNegocio(l.id, { activo: !l.activo }), l.activo ? `${l.nombre} desactivada` : `${l.nombre} activada`);

  if (!lineas) return <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}><Spinner size={16} /> Cargando líneas de negocio...</div>;

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <p className={styles.sub} style={{ margin: 0 }}>
        Los gastos de cada proveedor se reparten entre estas líneas según los porcentajes de su ficha (pestaña Proveedores).
        Se ven en el Flujo de Efectivo y en el Libro Mayor.
      </p>
      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center" }}>
        <input className={styles.buscar} style={{ marginLeft: 0, flex: "1 1 220px" }} placeholder="Nueva línea de negocio (p. ej. Outdoor)…"
          value={nombre} onChange={(e) => setNombre(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && nombre.trim() && !ocupado && crear()} />
        <Button icon={Plus} disabled={!nombre.trim() || ocupado} onClick={crear}>Agregar</Button>
      </div>
      <DataTable
        rows={lineas}
        empty="Aún no hay líneas de negocio"
        columns={[
          {
            key: "nombre", label: "Línea de negocio",
            render: (l) => (
              <>
                <strong style={{ fontWeight: 600 }}>{l.nombre}</strong>
                {!l.activo && <> <Badge tone="gray">Inactiva</Badge></>}
              </>
            ),
          },
          { key: "proveedores", label: "Proveedores", align: "right", width: "130px", render: (l) => l._count?.proveedores || <span className={styles.sub}>—</span> },
          {
            key: "acciones", label: "", width: "230px",
            render: (l) => (
              <div className={styles.filaAcciones}>
                <Button size="sm" variant="ghost" icon={Pencil} aria-label={`Renombrar ${l.nombre}`} disabled={ocupado} onClick={() => renombrar(l)} />
                <Button size="sm" variant="ghost" icon={l.activo ? EyeOff : Eye} disabled={ocupado} onClick={() => alternar(l)}>
                  {l.activo ? "Desactivar" : "Activar"}
                </Button>
              </div>
            ),
          },
        ]}
      />

    </div>
  );
}
