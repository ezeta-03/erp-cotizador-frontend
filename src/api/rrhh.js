import api from "./axios";

// Recursos humanos. Editar configuración y empleados: solo ADMIN. Ver y cargar asistencia: ADMIN y CONTABLE.
export const getConfigRRHH = async () => (await api.get("/rrhh/configuracion")).data;
export const guardarConfigRRHH = async (datos) => (await api.put("/rrhh/configuracion", datos)).data;

export const getEmpleados = async () => (await api.get("/rrhh/empleados")).data;
export const crearEmpleado = async (datos) => (await api.post("/rrhh/empleados", datos)).data;
export const actualizarEmpleado = async (id, datos) => (await api.put(`/rrhh/empleados/${id}`, datos)).data;

// mes: aaaa-mm → { mes, config, filas: [{ empleadoId, dni, nombres, cargo, diasLaborables, asistencias, faltas, tardanzaMinutos }] }
export const getAsistencia = async (mes) => (await api.get("/rrhh/asistencia", { params: { mes } })).data;

// archivo: .xlsx, .xls o .csv del reloj → { importadas, noEncontrados: [dni], errores: [{ fila, motivo }] }
export const importarAsistencia = async (archivo) => {
  const form = new FormData();
  form.append("archivo", archivo);
  return (await api.post("/rrhh/asistencia/importar", form)).data;
};
