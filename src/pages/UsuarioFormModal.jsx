import { useEffect } from "react";
import { X } from "lucide-react";
import CampoPassword, { RequisitosPassword } from "../components/ui/CampoPassword";
import styles from "../styles/formModal.module.scss";

export default function UsuarioFormModal({ form, setForm, editId, onSubmit, onCancel }) {
  useEffect(() => {
    const onEsc = (e) => { if (e.key === "Escape") onCancel(); };
    document.addEventListener("keydown", onEsc);
    return () => document.removeEventListener("keydown", onEsc);
  }, [onCancel]);

  return (
    <div className={styles.formOverlay} onClick={(e) => e.target === e.currentTarget && onCancel()}>
      <div className={styles.formModal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.formModalHeader}>
          <h3>{editId ? "Editar Usuario" : "Invitar Usuario"}</h3>
          <button className={styles.btnClose} onClick={onCancel}><X size={18} /></button>
        </div>

        <form onSubmit={onSubmit} className={styles.formModalBody}>
          <div className={styles.formField}>
            <label>Nombre completo</label>
            <input
              placeholder="Ej. Juan Pérez"
              value={form.nombre}
              onChange={(e) => setForm({ ...form, nombre: e.target.value })}
              required
            />
          </div>

          <div className={styles.formField}>
            <label>Correo electrónico</label>
            <input
              type="email"
              placeholder="usuario@empresa.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
          </div>

          <div className={styles.formField}>
            <label>Rol</label>
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
            >
              <option value="ADMIN">Administrador</option>
              <option value="VENTAS">Ventas</option>
              <option value="CONTABLE">Contabilidad</option>
            </select>
          </div>

          <div className={styles.formField}>
            <label>Apariencia (marca)</label>
            <select
              value={form.marca ?? "ZAAZMAGO"}
              onChange={(e) => setForm({ ...form, marca: e.target.value })}
            >
              <option value="ZAAZMAGO">Zaazmago</option>
              <option value="NETWISE">Netwise</option>
            </select>
          </div>

          {editId && (
            <div className={styles.formField}>
              <label htmlFor="usuario-password">Nueva contraseña</label>
              <CampoPassword
                id="usuario-password"
                autoComplete="new-password"
                placeholder="Dejar vacío para no cambiar"
                value={form.password ?? ""}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
              {form.password && <RequisitosPassword password={form.password} />}
            </div>
          )}

          <div className={styles.formActions}>
            <button type="submit" className={styles.btnPrimary}>
              {editId ? "Actualizar" : "Enviar invitación"}
            </button>
            <button type="button" className={styles.btnGhost} onClick={onCancel}>
              Cancelar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
