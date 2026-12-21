import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { restablecerPassword } from "../api/auth";
import CampoPassword, { RequisitosPassword } from "../components/ui/CampoPassword";
import { passwordEsSegura, AVISO_PASSWORD_DEBIL } from "../utils/passwordSegura";
import styles from "./Login.module.scss";

export default function RestablecerContrasena() {
  const [params] = useSearchParams();
  const token = params.get("token");

  const [password, setPassword] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [listo, setListo] = useState(false);
  const [error, setError] = useState(token ? "" : "El enlace está incompleto. Solicita uno nuevo.");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!passwordEsSegura(password)) return setError(AVISO_PASSWORD_DEBIL);
    if (password !== confirmar) return setError("Las contraseñas no coinciden.");
    setGuardando(true);
    setError("");
    try {
      await restablecerPassword(token, password);
      setListo(true);
    } catch (err) {
      setError(err.response?.data?.message || "No se pudo cambiar la contraseña. Intenta de nuevo.");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <div className={styles.logoMark}>
          <img src="/square.jpeg" alt="Zaazmago" />
        </div>

        <h1 className={styles.title}>{listo ? "Contraseña actualizada" : "Crea una nueva contraseña"}</h1>
        <p className={styles.subtitle} role={listo ? "status" : undefined}>
          {listo ? "Ya puedes entrar con tu nueva contraseña" : "Elige una contraseña segura que no uses en otro sitio"}
        </p>

        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          {!listo && token && (
            <>
              <div className={styles.field}>
                <label htmlFor="nueva">Nueva contraseña</label>
                <CampoPassword
                  id="nueva"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setError(""); }}
                  aria-describedby="requisitos-nueva"
                  required
                />
                <RequisitosPassword password={password} id="requisitos-nueva" />
              </div>
              <div className={styles.field}>
                <label htmlFor="confirmar">Confirmar contraseña</label>
                <CampoPassword
                  id="confirmar"
                  autoComplete="new-password"
                  value={confirmar}
                  onChange={(e) => { setConfirmar(e.target.value); setError(""); }}
                  required
                />
              </div>
            </>
          )}
          {error && <p className={styles.error} role="alert">{error}</p>}
          {!listo && token && (
            <button type="submit" className={styles.btnSubmit} disabled={guardando}>
              {guardando ? "Guardando…" : "Guardar contraseña"}
            </button>
          )}
          {/enlace/i.test(error) && (
            <Link to="/recuperar" className={styles.enlace}>Solicitar un enlace nuevo</Link>
          )}
          <Link to="/erp" className={styles.enlace}>{listo ? "Iniciar sesión" : "Volver a iniciar sesión"}</Link>
        </form>
      </div>
    </div>
  );
}
