// Mismas reglas que valida el backend (src/utils/passwordSegura.js).
export const REQUISITOS_PASSWORD = [
  { texto: "Al menos 8 caracteres", cumple: (p) => p.length >= 8 },
  { texto: "Una minúscula", cumple: (p) => /[a-zñáéíóúü]/.test(p) },
  { texto: "Una mayúscula", cumple: (p) => /[A-ZÑÁÉÍÓÚÜ]/.test(p) },
  { texto: "Un número", cumple: (p) => /\d/.test(p) },
  { texto: "Un símbolo (por ejemplo ! # $ % *)", cumple: (p) => /[^A-Za-z0-9ñÑáéíóúüÁÉÍÓÚÜ\s]/.test(p) },
];

export const passwordEsSegura = (p) => REQUISITOS_PASSWORD.every((r) => r.cumple(p));

export const AVISO_PASSWORD_DEBIL = "La contraseña aún no cumple todos los requisitos.";
