import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";
import { getMisCotizaciones, responderCotizacion } from "../api/cotizaciones";
import { descargarPDFInteligente } from "../api/pdf";
import CotizacionPDFPreview from "../coomponents/CotizacionPDFPreview";
import { nombreItem } from "../utils/cotizacionItem";
import styles from "./MiCotizacion.module.scss";
import ResumenCliente from "../components/cliente/ResumenCliente";
import { soles } from "../utils/formato";
import { desglosarTotal } from "../utils/igv";
import { EstadoCotizacionBadge as EstadoBadge } from "../components/ui";
import DataTable from "../components/ui/DataTable";
import dt from "../components/ui/DataTable.module.scss";

const ESTADOS = ["TODAS", "PENDIENTE", "APROBADA", "RENEGOCIACION", "FACTURADA"];


const fmt = (v) =>
  soles(v ?? 0);

export default function MiCotizacion() {
  const [cotizaciones, setCotizaciones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filtroEstado, setFiltroEstado] = useState("TODAS");
  const [busqueda, setBusqueda] = useState("");
  const [selected, setSelected] = useState(null);
  const [comentario, setComentario] = useState("");
  const [respondiendo, setRespondiendo] = useState(false);
  const token = localStorage.getItem("token");

  useEffect(() => {
    getMisCotizaciones()
      .then(setCotizaciones)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const ultimaId = cotizaciones.length > 0 ? Math.max(...cotizaciones.map((c) => c.id)) : null;

  // Aprobar está dentro de la vista: una pendiente siempre se puede abrir, aunque haya otra más nueva.
  const puedeVer = (c) => c.id === ultimaId || c.estado === "PENDIENTE";

  const filtradas = cotizaciones.filter(
    (c) => filtroEstado === "TODAS" || c.estado === filtroEstado
  );

  const responder = async (estado) => {
    if (!selected) return;
    setRespondiendo(true);
    try {
      const updated = await responderCotizacion(selected.id, estado, comentario);
      setCotizaciones((prev) =>
        prev.map((c) =>
          c.id === updated.id
            ? { ...c, estado: updated.estado, respuestaComentario: updated.respuestaComentario }
            : c
        )
      );
      setSelected((prev) => ({
        ...prev,
        estado: updated.estado,
        respuestaComentario: updated.respuestaComentario,
      }));
      setComentario("");
    } catch (err) {
      alert(err.response?.data?.message || "Error al responder");
    } finally {
      setRespondiendo(false);
    }
  };

  if (loading) {
    return (
      <div className={styles.container}>
        <p className={styles.empty}>Cargando cotizaciones...</p>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <ResumenCliente />

      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Mis Cotizaciones</h1>
          <p className={styles.subtitle}>Historial y estado de tus cotizaciones</p>
        </div>
      </div>

      <div className={styles.filtros}>
        {ESTADOS.map((f) => (
          <button
            key={f}
            className={`${styles.filtroBtn} ${filtroEstado === f ? styles.active : ""}`}
            onClick={() => setFiltroEstado(f)}
          >
            {f}
          </button>
        ))}
      </div>

      <DataTable
        rows={filtradas.filter((c) => !busqueda || `${c.numero} ${c.usuario?.nombre ?? ""}`.toLowerCase().includes(busqueda.toLowerCase()))}
        search={{ value: busqueda, onChange: setBusqueda, placeholder: "Buscar por número o vendedor…" }}
        empty="No hay cotizaciones para mostrar."
        columns={[
          { key: "numero", label: "Número", width: "130px", render: (c) => c.numero },
          { key: "vendedor", label: "Vendedor", width: "170px", render: (c) => c.usuario?.nombre },
          { key: "total", label: "Total", align: "right", width: "120px", render: (c) => <span className={styles.tdTotal}>{fmt(c.total)}</span> },
          {
            key: "estado", label: "Estado", width: "170px",
            render: (c) => (
              <>
                <EstadoBadge estado={c.estado} />
                {c.respuestaComentario && <div className={styles.tdComentario}>"{c.respuestaComentario}"</div>}
              </>
            ),
          },
          {
            key: "fecha", label: "Fecha", width: "120px",
            render: (c) => (
              <>
                <div>{new Date(c.createdAt).toLocaleDateString("es-PE")}</div>
                <div className={dt.sub}>
                  {new Date(c.createdAt).toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" })}
                </div>
              </>
            ),
          },
          {
            key: "acciones", label: "", width: "90px",
            render: (c) => (
              <button
                className={styles.btnOutline}
                onClick={() => { setSelected(c); setComentario(""); }}
                disabled={!puedeVer(c)}
                title={puedeVer(c) ? "" : "Solo puedes ver la última cotización y las que esperan tu respuesta"}
              >
                Ver
              </button>
            ),
          },
        ]}
      />

      {selected && (() => {
        const cot = selected;
        const total = cot.total || 0;
        const { valorVenta, igvMonto } = desglosarTotal(total, cot.conIgv);
        const fecha = new Date(cot.createdAt).toLocaleDateString("es-PE", {
          day: "2-digit",
          month: "long",
          year: "numeric",
        });
        const previewItems = (cot.items || []).map((item) => ({
          nombre: nombreItem(item),
          descripcion: item.descripcion,
          medidaAncho: item.medidaAncho,
          medidaAlto: item.medidaAlto,
          medida: item.medida,
          unidad: item.producto?.unidad,
          cantidad: item.cantidad,
          precio: item.precio,
          subtotal: item.subtotal,
        }));

        return (
          <div className={styles.previewOverlay}>
            <div className={styles.previewModal}>
              <div className={styles.previewActions}>
                <button
                  className={styles.btnDescargar}
                  onClick={async () => {
                    try { await descargarPDFInteligente(cot, token); }
                    catch { alert("Error descargando PDF"); }
                  }}
                >
                  <Download size={15} /> Descargar PDF
                </button>
                <button className={styles.btnCerrar} onClick={() => setSelected(null)}>
                  <X size={15} /> Cerrar
                </button>
              </div>

              <CotizacionPDFPreview
                numero={cot.numero}
                fecha={fecha}
                estado={cot.estado}
                cliente={cot.cliente}
                conIgv={cot.conIgv !== false}
                items={previewItems}
                valorVenta={valorVenta}
                igvMonto={igvMonto}
                total={total}
              />

              {cot.estado === "PENDIENTE" && (
                <div className={styles.respondForm}>
                  <textarea
                    className={styles.comentarioInput}
                    placeholder="Comentario (opcional)..."
                    value={comentario}
                    onChange={(e) => setComentario(e.target.value)}
                    rows={3}
                  />
                  <div className={styles.respondActions}>
                    <button
                      className={styles.btnRechazar}
                      onClick={() => responder("RENEGOCIACION")}
                      disabled={respondiendo}
                    >
                      Rechazar
                    </button>
                    <button
                      className={styles.btnAprobar}
                      onClick={() => responder("APROBADA")}
                      disabled={respondiendo}
                    >
                      Aprobar
                    </button>
                  </div>
                </div>
              )}

              {cot.respuestaComentario && !["PENDIENTE"].includes(cot.estado) && (
                <div className={styles.comentarioDisplay}>
                  <span className={styles.comentarioLabel}>Tu comentario</span>
                  <p>"{cot.respuestaComentario}"</p>
                </div>
              )}
            </div>
          </div>
        );
      })()}
    </div>
  );
}
