import api from "./axios";

// Planilla mensual de RRHH. Calcular, recalcular, descuentos, cerrar y pagar: ADMIN y CONTABLE
// (editar descuentos, cerrar y pagar: según la pantalla, solo ADMIN).
export const getPlanillas = async () => (await api.get("/rrhh/planillas")).data;
export const getPlanilla = async (id) => (await api.get(`/rrhh/planillas/${id}`)).data;
export const crearPlanilla = async (periodo) => (await api.post("/rrhh/planillas", { periodo })).data;
export const recalcularPlanilla = async (id) => (await api.post(`/rrhh/planillas/${id}/recalcular`)).data;
export const guardarDescuentoPlanilla = async (id, empleadoId, otrosDescuentos) =>
  (await api.put(`/rrhh/planillas/${id}/descuentos/${empleadoId}`, { otrosDescuentos })).data;
export const cerrarPlanilla = async (id) => (await api.post(`/rrhh/planillas/${id}/cerrar`)).data;
export const pagarPlanilla = async (id, datos) => (await api.post(`/rrhh/planillas/${id}/pagar`, datos)).data;
