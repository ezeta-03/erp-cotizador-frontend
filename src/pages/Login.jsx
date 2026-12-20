import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import api from "../api/axios";
import useAuth from "../auth/useAuth";
import styles from "./Login.module.scss";

// Si el servidor responde en menos de este tiempo, no se muestra la pantalla de carga.
// Solo aparece cuando el backend estaba dormido (Render) y tarda en despertar.
const UMBRAL_SPLASH_MS = 1200;

export default function Login() {
  const { login } = useAuth();
  // Despierta el backend mientras el usuario escribe sus credenciales.
  useEffect(() => { api.get("/health").catch(() => {}); }, []);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false); // pantalla de carga (solo si el servidor tarda)
  const [despertando, setDespertando] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    // Solo si la respuesta tarda, mostramos la pantalla de carga.
    const timer = setTimeout(() => {
      setDespertando(true);
      setLoading(true);
    }, UMBRAL_SPLASH_MS);
    try {
      const res = await api.post("/auth/login", { email, password });
      clearTimeout(timer);
      setDespertando(false);
      setLoading(false);
      login(res.data.token, res.data.user);
    } catch (err) {
      clearTimeout(timer);
      setDespertando(false);
      setLoading(false);
      alert(err.response?.data?.message || "Error al iniciar sesión");
    }
  };

  if (loading) {
    return (
      <div className={styles.loaderOverlay}>
        <div className={styles.loaderContent}>
          <img src="/mascota/zaazmago-traje.webp" alt="" aria-hidden="true" className={styles.loaderMascota} />
          <img src="/zaazmago_holding.png" alt="Zaazmago" className={styles.loaderLogo} />
          <div className={styles.loaderModulo}>Zaazmago ERP</div>
          <div className={styles.progressBar}>
            <div className={styles.progressIndeterminate} />
          </div>
          <span className={styles.loaderFrase}>{despertando ? "Despertando el servidor, un momento…" : "Verificando credenciales…"}</span>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <div className={styles.logoMark}>
          <img src="/square.jpeg" alt="Zaazmago" />
        </div>

        <h1 className={styles.title}>Bienvenido</h1>
        <p className={styles.subtitle}>Ingresa tus credenciales para continuar</p>

        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.field}>
            <label>Email</label>
            <input
              type="email"
              placeholder="correo@empresa.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className={styles.field}>
            <label>Contraseña</label>
            <div className={styles.inputWrapper}>
              <input
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className={styles.eyeBtn}
                onClick={() => setShowPassword(p => !p)}
                tabIndex={-1}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button type="submit" className={styles.btnSubmit}>
            Iniciar Sesión
          </button>
          <Link to="/recuperar" className={styles.enlace}>¿Olvidaste tu contraseña?</Link>
        </form>
      </div>
    </div>
  );
}
