import { useState } from "react";
import { Link } from "react-router-dom";
import { solicitarRecuperacion } from "../api/auth";
import styles from "./Login.module.scss";

export default function OlvideContrasena() {
  const [email, setEmail] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setEnviando(true);
    setError("");
    try {
      await solicitarRecuperacion(email);
      setEnviado(true);
    } catch (err) {
      setError(err.response?.data?.message || "No se pudo enviar la solicitud. Intenta de nuevo.");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <div className={styles.logoMark}>
          <img src="/square.jpeg" alt="Zaazmago" />
        </div>

        {enviado ? (
          <div role="status">
            <h1 className={styles.title}>Revisa tu correo</h1>
            <p className={styles.subtitle}>
              Si {email} tiene una cuenta activa, recibirás un enlace para crear una nueva contraseña.
              Vence en 1 hora. Si no lo ves, revisa la carpeta de spam.
            </p>
          </div>
        ) : (
          <>
            <h1 className={styles.title}>Recupera tu contraseña</h1>
            <p className={styles.subtitle}>Te enviaremos un enlace para crear una nueva</p>
          </>
        )}

        <form className={styles.form} onSubmit={handleSubmit}>
          {!enviado && (
            <>
              <div className={styles.field}>
                <label htmlFor="email">Email</label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="correo@empresa.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              {error && <p className={styles.error} role="alert">{error}</p>}
              <button type="submit" className={styles.btnSubmit} disabled={enviando}>
                {enviando ? "Enviando…" : "Enviar enlace"}
              </button>
            </>
          )}
          <Link to="/erp" className={styles.enlace}>Volver a iniciar sesión</Link>
        </form>
      </div>
    </div>
  );
}
