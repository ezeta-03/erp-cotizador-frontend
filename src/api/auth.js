import api from "./axios";

export const solicitarRecuperacion = (email) =>
  api.post("/auth/recuperar", { email }).then((r) => r.data);

export const restablecerPassword = (token, password) =>
  api.post("/auth/restablecer", { token, password }).then((r) => r.data);

export const cambiarPassword = (actual, nueva) =>
  api.post("/auth/cambiar-password", { actual, nueva }).then((r) => r.data);
