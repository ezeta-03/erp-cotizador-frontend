import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "./AuthContext";
import api from "../api/axios";

// Cada 10 minutos con la pestaña abierta, un ping mantiene despierto el backend (Render duerme tras 15 min sin uso).
const PING_MS = 10 * 60 * 1000;

// Lee los datos del token. Es base64url en UTF-8: atob solo no basta, porque
// falla con "-" y "_" y rompe las tildes. Si el token no se puede leer, no hay sesión.
function leerToken(token) {
  try {
    const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
}

export default function AuthProvider({ children }) {
  const navigate = useNavigate();

  const [user, setUser] = useState(() => {
    const token = localStorage.getItem("token");
    return token ? leerToken(token) : null;
  });

  useEffect(() => {
    const ping = () => api.get("/health").catch(() => {});
    const id = setInterval(ping, PING_MS);
    return () => clearInterval(id);
  }, []);

  // Marca de la interfaz (solo apariencia): <html data-marca="netwise"> activa
  // los tokens de Netwise en _theme.scss. Sin sesión, vuelve a Zaazmago.
  useEffect(() => {
    const root = document.documentElement;
    const esNetwise = user?.marca === "NETWISE";
    if (esNetwise) root.dataset.marca = "netwise";
    else delete root.dataset.marca;
    document.title = esNetwise ? "ERP | NETWISE" : "ERP | ZAAZMAGO";
  }, [user?.marca]);

  const login = (token, user) => {
    localStorage.setItem("token", token);
    localStorage.setItem("role", user.role);
    localStorage.setItem("nombre", user.nombre);
    setUser(user);
    navigate(`/erp/${user.role.toLowerCase()}`);
  };

  const logout = () => {
    localStorage.removeItem("token");
    setUser(null);
    navigate("/erp");
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
