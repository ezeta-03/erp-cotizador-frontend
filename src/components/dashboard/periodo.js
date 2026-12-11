// Mes en curso como aaaa-mm, y su primer y último día (sin pasar de hoy).
export const hoyIso = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Lima" });
export const mesActual = () => hoyIso().slice(0, 7);
export const rangoDeMes = (mes) => {
  const [a, m] = mes.split("-").map(Number);
  const ultimoDia = new Date(a, m, 0).getDate();
  const ultimo = `${mes}-${String(ultimoDia).padStart(2, "0")}`;
  return { desde: `${mes}-01`, hasta: ultimo > hoyIso() ? hoyIso() : ultimo };
};
