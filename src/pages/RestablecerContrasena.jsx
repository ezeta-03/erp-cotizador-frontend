import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { restablecerPassword } from "../api/auth";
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
          {listo ? "Ya puedes entrar con tu nueva contraseña" : "Usa al menos 6 caracteres"}
        </p>

        <form className={styles.form} onSubmit={handleSubmit}>
          {!listo && token && (
            <>
              <div className={styles.field}>
                <label htmlFor="nueva">Nueva contraseña</label>
                <input
                  id="nueva"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                />
              </div>
              <div className={styles.field}>
                <label htmlFor="confirmar">Confirmar contraseña</label>
                <input
                  id="confirmar"
                  type="password"
                  autoComplete="new-password"
                  value={confirmar}
                  onChange={(e) => setConfirmar(e.target.value)}
                  required
                  minLength={6}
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
          {error && <Link to="/recuperar" className={styles.enlace}>Solicitar un enlace nuevo</Link>}
          <Link to="/erp" className={styles.enlace}>{listo ? "Iniciar sesión" : "Volver a iniciar sesión"}</Link>
        </form>
      </div>
    </div>
  );
}
