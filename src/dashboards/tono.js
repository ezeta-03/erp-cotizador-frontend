import { token } from "../styles/tokens";

/** Tonalidad por porcentaje de avance: verde ≥100, ámbar ≥70, rojo el resto. */
export function toneColor(pct) {
  if (pct >= 100) return token("--color-success");
  if (pct >= 70) return token("--color-warning");
  return token("--color-danger");
}
