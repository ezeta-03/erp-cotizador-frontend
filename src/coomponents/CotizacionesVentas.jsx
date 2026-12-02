import { useEffect, useState } from "react";
import { getCotizaciones } from "../api/cotizaciones";
import { getComprobantes } from "../api/comprobantes";
import Comprobantes from "./Comprobantes";
import NuevaFacturaDrawer from "./NuevaFacturaDrawer";
import ComprobanteExternoDrawer from "./ComprobanteExternoDrawer";
import styles from "./CotizacionesVentas.module.scss";
import DataTable from "../components/ui/DataTable";
import dt from "../components/ui/DataTable.module.scss";
import { useToast } from "./Toast";
import Ayuda from "../components/ayuda/Ayuda";
import Spinner from "./Spinner";
import { soles } from "../utils/formato";

const fmt = (v) =>
  soles(v ?? 0);

export default function CotizacionesVentas() {
  const [cotizaciones, setCotizaciones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filtroEstado, setFiltroEstado] = useState("TODAS");
  const [filtroCliente, setFiltroCliente] = useState("");
  const [filtroVendedor, setFiltroVendedor] = useState("");
  // Cotización facturada en el portal SOL: se registra su comprobante (para
  // cobrarlo en Cuentas por cobrar) y la cotización pasa a FACTURADA.
  const [externoDe, setExternoDe] = useState(null);
  const [vista, setVista] = useState("COTIZACIONES");
  const [comprobantes, setComprobantes] = useState([]);
  const [emision, setEmision] = useState(null); // { cotizacionId, tipo }: formulario abierto
  const { show: showToast, ToastNode } = useToast();

  const cargarComprobantes = () =>
    getComprobantes()
      .then(setComprobantes)
      .catch((err) => console.error("❌ Error cargando comprobantes:", err));

  useEffect(() => {
    cargarComprobantes();
    getCotizaciones()
      .then(setCotizaciones)
      .catch((err) => {
        console.error("❌ Error cargando cotizaciones:", err);
        setError("No se pudieron cargar las cotizaciones");
      })
      .finally(() => setLoading(false));
  }, []);

  // Comprobante vigente por cotización: el último no rechazado y no anulado con
  // nota de crédito total (la API devuelve los más recientes primero).
  const anulados = new Set(
    comprobantes
      .filter((c) => c.tipo === "NOTA_CREDITO" && c.estado === "ACEPTADO" && ["01", "02", "06"].includes(c.motivoCodigo))
      .map((c) => c.referenciaId)
  );
  const vigentePorCotizacion = {};
  for (const c of comprobantes) {
    if (["NOTA_CREDITO", "NOTA_DEBITO"].includes(c.tipo) || c.estado === "RECHAZADO" || anulados.has(c.id) || !c.cotizacionId) continue;
    vigentePorCotizacion[c.cotizacionId] ??= c;
  }

  // Al emitir desde una cotización, el backend la pasa a FACTURADA si SUNAT acepta.
  const alEmitir = (c) => {
    cargarComprobantes();
    if (c.estado === "ACEPTADO" && c.cotizacionId) {
      setCotizaciones((prev) =>
        prev.map((x) => (x.id === c.cotizacionId && x.estado === "APROBADA" ? { ...x, estado: "FACTURADA" } : x))
      );
    }
  };

  const tieneRuc = (cot) => /^(10|15|16|17|20)\d{9}$/.test(String(cot.cliente?.documento || "").trim());

  const filtradas = cotizaciones.filter((c) => {
    const matchEstado = filtroEstado === "TODAS" || c.estado === filtroEstado;
    const matchCliente = !filtroCliente || c.cliente?.nombreComercial?.toLowerCase().includes(filtroCliente.toLowerCase());
    const matchVendedor = !filtroVendedor || c.usuario?.nombre?.toLowerCase().includes(filtroVendedor.toLowerCase());
    return matchEstado && matchCliente && matchVendedor;
  });

  if (loading) return (
    <div className={styles.info} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem" }}>
      <Spinner size={18} /> Cargando cotizaciones...
    </div>
  );
  if (error) return <p className={styles.info}>{error}</p>;

  return (
    <>
    {ToastNode}
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h2 className={styles.heading}>Facturar<Ayuda pantalla="facturar" /></h2>
          <p className={styles.subtitle}>
            {vista === "COTIZACIONES"
              ? `${filtradas.length} cotizacion${filtradas.length !== 1 ? "es" : ""}`
              : `${comprobantes.length} comprobante${comprobantes.length !== 1 ? "s" : ""} electrónico${comprobantes.length !== 1 ? "s" : ""}`}
          </p>
        </div>
      </div>

      <div className={styles.filtros}>
        {[["COTIZACIONES", "Cotizaciones"], ["COMPROBANTES", "Comprobantes SUNAT"]].map(([v, label]) => (
          <button
            key={v}
            className={`${styles.filtroBtn} ${vista === v ? styles.active : ""}`}
            onClick={() => setVista(v)}
          >
            {label}
          </button>
        ))}
      </div>

      {vista === "COMPROBANTES" ? (
        <Comprobantes comprobantes={comprobantes} onActualizado={cargarComprobantes} showToast={showToast} />
      ) : (
      <>

      <DataTable
        rows={filtradas}
        search={{ value: filtroCliente, onChange: setFiltroCliente, placeholder: "Buscar por cliente…" }}
        filters={[
          {
            label: "Estado", value: filtroEstado, onChange: setFiltroEstado,
            options: ["TODAS", "PENDIENTE", "APROBADA", "RENEGOCIACION", "FACTURADA"].map((e) => ({ value: e, label: e === "TODAS" ? "Todos los estados" : e })),
          },
          {
            label: "Vendedor", value: filtroVendedor, onChange: setFiltroVendedor,
            options: [
              { value: "", label: "Todos los vendedores" },
              ...[...new Set(cotizaciones.map((c) => c.usuario?.nombre).filter(Boolean))].sort().map((v) => ({ value: v, label: v })),
            ],
          },
        ]}
        empty="No hay resultados para los filtros seleccionados."
        columns={[
          { key: "numero", label: "Número", width: "130px", render: (c) => c.numero },
          { key: "cliente", label: "Cliente", render: (c) => c.cliente?.nombreComercial },
          { key: "vendedor", label: "Vendedor", width: "150px", render: (c) => c.usuario?.nombre },
          {
            key: "estado", label: "Estado", width: "130px",
            render: (c) => <span className={`${styles.estado} ${styles[c.estado]}`}>{c.estado}</span>,
          },
          {
            key: "total", label: "Total", align: "right", width: "130px",
            render: (c) => (
              <>
                {fmt(c.total)}
                <div className={dt.sub}>{c.condicionPago === "CREDITO" ? `Crédito ${c.diasCredito} días` : "Contado"}</div>
              </>
            ),
          },
          {
            key: "sol", label: "Portal SOL", width: "170px",
            render: (c) => (
              <button
                className={styles.btnFacturar}
                onClick={() => setExternoDe(c)}
                disabled={!["APROBADA", "FACTURADA"].includes(c.estado) || !!vigentePorCotizacion[c.id]}
                title="Registrar el comprobante emitido en el portal SOL (para cobrarlo en el ERP)"
              >
                Registrar factura SOL
              </button>
            ),
          },
          {
            key: "sunat", label: "Comprobante SUNAT", width: "240px",
            render: (c) => vigentePorCotizacion[c.id] ? (
              <button className={styles.filtroBtn} onClick={() => setVista("COMPROBANTES")}>
                {vigentePorCotizacion[c.id].numero} · {vigentePorCotizacion[c.id].estado}
              </button>
            ) : ["APROBADA", "FACTURADA"].includes(c.estado) ? (
              <div style={{ display: "flex", gap: "0.35rem" }}>
                {["FACTURA", "BOLETA"].map((tipo) => {
                  const sinRuc = tipo === "FACTURA" && !tieneRuc(c);
                  return (
                    <button
                      key={tipo}
                      className={styles.btnFacturar}
                      onClick={() => setEmision({ cotizacionId: c.id, tipo })}
                      disabled={sinRuc}
                      title={sinRuc ? "El cliente no tiene RUC: solo puede recibir boleta" : `Revisar y emitir ${tipo === "FACTURA" ? "factura" : "boleta"}`}
                    >
                      {tipo === "FACTURA" ? "Factura" : "Boleta"}
                    </button>
                  );
                })}
              </div>
            ) : (
              <span style={{ color: "var(--color-text3)" }}>—</span>
            ),
          },
        ]}
      />
      </>
      )}
    </div>
    <NuevaFacturaDrawer
      open={!!emision}
      cotizacionId={emision?.cotizacionId}
      tipoInicial={emision?.tipo}
      onClose={() => setEmision(null)}
      onEmitido={alEmitir}
      showToast={showToast}
    />
    <ComprobanteExternoDrawer
      open={!!externoDe}
      cotizacion={externoDe}
      onClose={() => setExternoDe(null)}
      onRegistrado={alEmitir}
      showToast={showToast}
    />
    </>
  );
}
