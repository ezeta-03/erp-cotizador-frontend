import { useEffect, useState } from "react";
import { Eye, EyeOff, Pencil, Plus } from "lucide-react";
import { Badge, Button } from "../components/ui";
import { actualizarCategoriaGasto, crearCategoriaGasto, getCategoriasGasto } from "../api/cuentas";
import { GRUPO_GASTO_LABEL } from "../constants/cuentas";
import Spinner from "./Spinner";
import styles from "../pages/cuentas.module.scss";

const TONO_GRUPO = { COSTO_VENTA: "purple", GASTO_OPERATIVO: "blue" };

// Catálogo editable de categorías de gasto (pestaña de Cuentas por pagar).
// Las categorías no se borran: se desactivan, para no perder la clasificación
// de los documentos ya registrados. onCambio: para refrescar los selectores.
export default function CategoriasGasto({ showToast, onCambio }) {
  const [arbol, setArbol] = useState(null);
  const [nueva, setNueva] = useState({ nombre: "", grupo: "GASTO_OPERATIVO" });
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    getCategoriasGasto(true).then(setArbol).catch(() => setArbol([]));
  }, []);

  const ejecutar = async (accion, exito) => {
    setOcupado(true);
    try {
      setArbol(await accion());
      if (exito) showToast(exito, "success");
      onCambio?.();
      return true;
    } catch (err) {
      showToast(err.response?.data?.message || "No se pudo guardar la categoría");
      return false;
    } finally {
      setOcupado(false);
    }
  };

  const crearPrincipal = async () => {
    if (await ejecutar(() => crearCategoriaGasto(nueva), `Categoría ${nueva.nombre} creada`)) setNueva({ ...nueva, nombre: "" });
  };
  const crearSub = (padre) => {
    const nombre = prompt(`Nueva subcategoría de ${padre.nombre}:`);
    if (nombre?.trim()) ejecutar(() => crearCategoriaGasto({ nombre: nombre.trim(), padreId: padre.id }), `Subcategoría ${nombre.trim()} creada`);
  };
  const renombrar = (c) => {
    const nombre = prompt("Nuevo nombre:", c.nombre);
    if (nombre?.trim() && nombre.trim() !== c.nombre) ejecutar(() => actualizarCategoriaGasto(c.id, { nombre: nombre.trim() }), "Categoría renombrada");
  };
  const alternar = (c) => ejecutar(() => actualizarCategoriaGasto(c.id, { activo: !c.activo }), c.activo ? `${c.nombre} desactivada` : `${c.nombre} activada`);
  const cambiarGrupo = (c, grupo) => ejecutar(() => actualizarCategoriaGasto(c.id, { grupo }), `${c.nombre}: ${GRUPO_GASTO_LABEL[grupo]}`);

  if (!arbol) return <div className={styles.cargando}><Spinner size={16} /> Cargando categorías...</div>;

  const fila = (c, padre) => (
    <tr key={c.id} className={c.activo ? undefined : styles.filaInactiva}>
      <td className={padre ? styles.tcHijo : undefined}>
        {padre ? <span className={styles.sub}>{padre.nombre} › </span> : null}
        <strong className={padre ? styles.pesoMedio : undefined}>{c.nombre}</strong>
        {!c.activo && <> <Badge tone="gray">Inactiva</Badge></>}
      </td>
      <td>
        {padre ? <span className={styles.sub}>{GRUPO_GASTO_LABEL[c.grupo]}</span> : (
          <select className={`${styles.buscar} ${styles.campoFiltro}`} value={c.grupo} disabled={ocupado}
            aria-label={`Grupo de ${c.nombre}`} onChange={(e) => cambiarGrupo(c, e.target.value)}>
            {Object.entries(GRUPO_GASTO_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        )}
      </td>
      <td className={styles.tcNum}>{c.documentos || <span className={styles.sub}>—</span>}</td>
      <td>
        <div className={styles.filaAcciones}>
          {!padre && c.activo && <Button size="sm" variant="ghost" icon={Plus} disabled={ocupado} onClick={() => crearSub(c)}>Subcategoría</Button>}
          <Button size="sm" variant="ghost" icon={Pencil} aria-label={`Renombrar ${c.nombre}`} disabled={ocupado} onClick={() => renombrar(c)} />
          <Button size="sm" variant="ghost" icon={c.activo ? EyeOff : Eye} disabled={ocupado} onClick={() => alternar(c)}>
            {c.activo ? "Desactivar" : "Activar"}
          </Button>
        </div>
      </td>
    </tr>
  );

  return (
    <div className={styles.pilaGrande}>
      <div className={styles.filaWrap}>
        <input className={`${styles.buscar} ${styles.campoNuevo}`} placeholder="Nueva categoría principal…"
          value={nueva.nombre} onChange={(e) => setNueva({ ...nueva, nombre: e.target.value })}
          onKeyDown={(e) => e.key === "Enter" && nueva.nombre.trim() && crearPrincipal()} />
        <select className={`${styles.buscar} ${styles.campoFiltro}`} value={nueva.grupo} aria-label="Grupo de la nueva categoría"
          onChange={(e) => setNueva({ ...nueva, grupo: e.target.value })}>
          {Object.entries(GRUPO_GASTO_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <Button icon={Plus} disabled={!nueva.nombre.trim() || ocupado} onClick={crearPrincipal}>Agregar</Button>
      </div>

      {Object.entries(GRUPO_GASTO_LABEL).map(([grupo, etiqueta]) => {
        const principales = arbol.filter((c) => c.grupo === grupo);
        return (
          <div key={grupo} className={`${styles.tablaWrap} ${styles.sinMargenInf}`}>
            <div className={styles.cabezaGrupo}>
              <Badge tone={TONO_GRUPO[grupo]}>{etiqueta}</Badge>
              <span className={styles.sub}>{principales.length} categoría{principales.length !== 1 ? "s" : ""}</span>
            </div>
            <table className={`${styles.tc} ${styles.tcAncha}`}>
              <thead>
                <tr>
                  {["Categoría", "Grupo", "Docs.", ""].map((h, i) => (
                    <th key={i} className={i === 2 ? styles.tcNum : undefined}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {principales.length === 0 && <tr><td colSpan={4} className={styles.tcVacio}>Sin categorías</td></tr>}
                {principales.flatMap((c) => [fila(c), ...c.hijos.map((h) => fila(h, c))])}
              </tbody>
            </table>
          </div>
        );
      })}
    </div>
  );
}
