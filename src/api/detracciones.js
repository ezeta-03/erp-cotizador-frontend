import api from "./axios";

// Detracciones que la empresa debe depositar en el Banco de la Nación. ADMIN / CONTABLE.

// estado: PENDIENTE | DEPOSITADA | TODAS → { filas, totales: { pendiente, vencido, cantidadPendientes } }
export const getDetracciones = async (estado = "PENDIENTE") => {
  const { data } = await api.get("/detracciones", { params: { estado } });
  return data;
};

// Traslado: { cuentaOrigenId, cuentaFinancieraId (BN), monto, fecha: "aaaa-mm-dd", numeroOperacion }
export const depositarDetraccion = async (id, datos) => {
  const { data } = await api.post(`/detracciones/${id}/depositar`, datos);
  return data;
};
