import api from "./axios";

// Resumen del cliente que inició sesión: sus cotizaciones y lo que tiene por pagar.
export const getDashboardCliente = async () => {
  const { data } = await api.get("/dashboard/cliente");
  return data;
};
