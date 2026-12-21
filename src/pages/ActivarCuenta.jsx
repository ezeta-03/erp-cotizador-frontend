import { useState } from "react";
import api from "../api/axios";
import { useSearchParams, useNavigate } from "react-router-dom";
import CampoPassword, { RequisitosPassword } from "../components/ui/CampoPassword";
import { passwordEsSegura, AVISO_PASSWORD_DEBIL } from "../utils/passwordSegura";
import styles from "./Login.module.scss";

export default function ActivarCuenta() {
  const [params] = useSearchParams();
  const token = params.get("token");
  const navigate = useNavigate();

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!passwordEsSegura(password)) return setError(AVISO_PASSWORD_DEBIL);
    if (password !== confirm) return setError("Las contraseñas no coinciden.");
    setError("");
    setLoading(true);
    try {
      await api.post("/auth/activar", { token, password });
      alert("Cuenta activada correctamente. Ahora puedes iniciar sesión.");
      navigate("/login");
    } catch (err) {
      setError(err.response?.data?.message || "Error activando cuenta");
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <div className={styles.page}>
        <p className={styles.subtitle}>Token inválido o enlace expirado.</p>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        {/* Panel izquierdo */}
        <div className={styles.leftPanel}>
          <video
            className={styles.videoBg}
            src="/background.webm"
            autoPlay
            loop
            muted
            playsInline
          />
          <div className={styles.leftContent}>
            <img src="/zaazmago_holding.png" alt="Zaazmago Holding" className={styles.leftLogo} />
            <div className={styles.leftModuleName}>
              ERP<br />
              <span>Módulo de</span><br />
              <span>Cotización</span>
            </div>
          </div>
        </div>

        {/* Panel derecho */}
        <div className={styles.rightPanel}>
          <div className={styles.formWrapper}>
            <div className={styles.logoMark}>
              <img src="/square.jpeg" alt="Logo" />
            </div>
            <h1 className={styles.title}>Activa tu cuenta</h1>
            <p className={styles.subtitle}>Crea tu contraseña para empezar a usar el sistema</p>

            <form className={styles.form} onSubmit={handleSubmit} noValidate>
              <div className={styles.field}>
                <label htmlFor="nueva">Nueva contraseña</label>
                <CampoPassword
                  id="nueva"
                  autoComplete="new-password"
                  placeholder="••••••••••••"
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
                  placeholder="••••••••••••"
                  value={confirm}
                  onChange={(e) => { setConfirm(e.target.value); setError(""); }}
                  required
                />
              </div>
              {error && <p className={styles.error} role="alert">{error}</p>}
              <button type="submit" className={styles.btnSubmit} disabled={loading}>
                {loading ? "Activando..." : "Activar cuenta"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
