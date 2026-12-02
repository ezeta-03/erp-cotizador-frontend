import api from "./axios";

// Dashboard por línea de negocio. linea: OUTDOOR | BTL | NETWISE.
// { kpis: { cotizaciones, cotizado, aprobado, facturado, tasaAprobacion }, mensual, estados, productos, ultimas }
export const getDashboardLinea = async (linea, params = {}) => {
  const { data } = await api.get(`/lineas/${linea}/dashboard`, { params });
  return data;
};
