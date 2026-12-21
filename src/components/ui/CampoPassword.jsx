import { useState } from "react";
import { Eye, EyeOff, Check, Circle } from "lucide-react";
import { REQUISITOS_PASSWORD } from "../../utils/passwordSegura";
import styles from "./CampoPassword.module.scss";

// Campo de contraseña con botón para mostrar u ocultar lo escrito.
// El estilo del input lo pone la página (o inputClassName).
export default function CampoPassword({ inputClassName, ...props }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className={styles.envoltura}>
      <input {...props} className={inputClassName} type={visible ? "text" : "password"} />
      <button
        type="button"
        className={styles.ojo}
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
        aria-pressed={visible}
      >
        {visible ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  );
}

// Lista de requisitos que se marcan mientras se escribe.
export function RequisitosPassword({ password, id }) {
  return (
    <ul className={styles.requisitos} id={id} aria-label="Requisitos de la contraseña">
      {REQUISITOS_PASSWORD.map((r) => {
        const ok = r.cumple(password);
        return (
          <li key={r.texto} className={ok ? styles.cumple : undefined}>
            {ok ? <Check size={14} aria-hidden="true" /> : <Circle size={14} aria-hidden="true" />}
            {r.texto}
            <span className={styles.oculto}>{ok ? " (cumplido)" : " (pendiente)"}</span>
          </li>
        );
      })}
    </ul>
  );
}
