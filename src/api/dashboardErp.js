import api from "./axios";

// Resumen general del ERP según el rol. desde/hasta: aaaa-mm-dd.
export const getDashboardErp = async ({ desde, hasta } = {}) => {
  const { data } = await api.get("/dashboard/erp", { params: { desde, hasta } });
  return data;
};
