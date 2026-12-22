import { useEffect, useState } from "react";
import { LayoutGrid, List, Plus, X, Download } from "lucide-react";
import { getCotizaciones, getCotizacionById, renegociarCotizacion, getCotizacionLog } from "../api/cotizaciones";
import { descargarPDFInteligente } from "../api/pdf";
import Ayuda from "../components/ayuda/Ayuda";
import styles from "./cotizacionesHistorial.module.scss";
import DataTable from "../components/ui/DataTable";
import dt from "../components/ui/DataTable.module.scss";
import CotizacionPDFPreview from "../coomponents/CotizacionPDFPreview";
import CotizacionModal from "./CotizacionModal";
import ConvertirReservaModal from "./ConvertirReservaModal";
import { crearCotizacion } from "../api/cotizaciones";
import useAuth from "../auth/useAuth";
import { useToast } from "../coomponents/Toast";
import { nombreItem } from "../utils/cotizacionItem";
import { soles } from "../utils/formato";
import { desglosarTotal } from "../utils/igv";
import { EstadoCotizacionBadge as EstadoBadge } from "../components/ui";
import { ESTADO_COTIZACION_META } from "../constants/estados";

const ESTADOS = ["TODAS", "PENDIENTE", "APROBADA", "FACTURADA", "RENEGOCIACION"];


const fmt = (v) =>
  soles(v ?? 0);

const SUBTITULOS = {
  outdoor: "Historial de cotizaciones outdoor (paneles y mupis)",
  btl: "Historial de cotizaciones BTL (productos)",
  netwise: "Historial de cotizaciones Netwise (servicios de agencia)",
};

export default function CotizacionesHistorial({ modulo }) {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";
  const token = localStorage.getItem("token");
  const { show: showToast, ToastNode } = useToast();

  const [cotizaciones, setCotizaciones] = useState([]);
  const [vista, setVista] = useState("tabla");
  const [filtroEstado, setFiltroEstado] = useState("TODAS");
  const [filtroCliente, setFiltroCliente] = useState("");
  const [filtroVendedor, setFiltroVendedor] = useState("");
  const [selectedCotizacion, setSelectedCotizacion] = useState(null);
  const [logCotizacion, setLogCotizacion] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [cotizacionARenegociar, setCotizacionARenegociar] = useState(null);
  const [cotAConvertir, setCotAConvertir] = useState(null);

  const cargarCotizaciones = () => getCotizaciones().then(setCotizaciones);

  useEffect(() => { cargarCotizaciones(); }, []);

  useEffect(() => {
    if (!selectedCotizacion) return;
    getCotizacionLog(selectedCotizacion.id).then(setLogCotizacion).catch(() => {});
  }, [selectedCotizacion]);

  const esCotizacionOutdoor = (c) => (c.items || []).some((i) => i.panelId != null);

  const filtradas = cotizaciones.filter((c) => {
    const matchEstado = filtroEstado === "TODAS" || c.estado === filtroEstado;
    const matchCliente = !filtroCliente || c.cliente.nombreComercial.toLowerCase().includes(filtroCliente.toLowerCase());
    const matchVendedor = !filtroVendedor || c.usuario?.nombre.toLowerCase().includes(filtroVendedor.toLowerCase());
    const esNetwise = c.marca === "NETWISE";
    const matchModulo = !modulo || (
      modulo === "netwise" ? esNetwise
        : modulo === "outdoor" ? !esNetwise && esCotizacionOutdoor(c)
        : !esNetwise && !esCotizacionOutdoor(c)
    );
    return matchEstado && matchCliente && matchVendedor && matchModulo;
  });

  const guardarCotizacion = async ({ clienteId, items, margen, conIgv, borradorId, condicionPago, diasCredito, cuentaBancariaIds }) => {
    const data = {
      clienteId,
      marca: modulo === "netwise" ? "NETWISE" : undefined,
      margen,
      conIgv,
      borradorId,
      condicionPago,
      diasCredito,
      cuentaBancariaIds,
      items: items.map((i) => ({
        productoId: i.productoId,
        panelId: i.panelId || null,
        servicioNetwiseId: i.servicioNetwiseId || null,
        nombre: i.nombre || null,
        descripcion: i.descripcion || "",
        cantidad: i.cantidad,
        medida: i.medida || 1,
        medidaAncho: i.medidaAncho || null,
        medidaAlto: i.medidaAlto || null,
        precio: i.precio,
        adicionales: i.adicionales.map((a) => ({
          id: a.id,
          nombre: a.nombre,
          precio: a.precio,
          seleccionado: a.seleccionado,
        })),
      })),
    };
    try {
      const cotizacion = await crearCotizacion(data);
      await descargarPDFInteligente(cotizacion, token);
      cargarCotizaciones();
    } catch (error) {
      console.error("Error creando cotización:", error);
      showToast(error.response?.data?.message ?? "Error creando cotización");
    }
  };

  const buildModalItems = (cot) =>
    (cot.items || []).map((item) => {
      const p = item.producto;
      const panel = item.panel;
      const tipoMedida = p?.tipoMedida || "UNIDAD";
      const medida = item.medida || 1;
      const medidaAncho = item.servicioNetwiseId ? null : item.medidaAncho || 1;
      const medidaAlto = item.servicioNetwiseId ? null : item.medidaAlto || 1;
      const sumaAdicionales = (item.adicionales || [])
        .filter((a) => a.seleccionado)
        .reduce((acc, a) => acc + Number(a.precio), 0);

      let precioFinalBase = p?.precio_final || item.servicioNetwise?.precio || 0;
      if (!p && panel) {
        const nombre = item.nombre || "";
        if (nombre.startsWith("Producción")) precioFinalBase = panel.costoProduccion || 0;
        else if (nombre.startsWith("Instalación")) precioFinalBase = panel.costoInstalacion || 0;
        else precioFinalBase = panel.precioMes || 0;
      }

      const precioBase = parseFloat((precioFinalBase * medida + sumaAdicionales).toFixed(2));
      return {
        productoId: p?.id,
        panelId: item.panelId || null,
        servicioNetwiseId: item.servicioNetwiseId || null,
        nombre: nombreItem(item),
        precio_final: precioFinalBase,
        unidad: p?.unidad || item.servicioNetwise?.unidad || "",
        tipoMedida,
        medida,
        medidaAncho,
        medidaAlto,
        precioBase,
        precio: item.precio,
        cantidad: item.cantidad,
        descripcion: item.descripcion || "",
        subtotalBase: parseFloat((precioBase * item.cantidad).toFixed(2)),
        subtotal: parseFloat((item.precio * item.cantidad).toFixed(2)),
        adicionales: (p?.adicionales || []).map((a) => ({
          id: a.id,
          nombre: a.nombre,
          precio: a.precio,
          seleccionado: (item.adicionales || []).some(
            (ca) => ca.adicionalId === a.id && ca.seleccionado
          ),
        })),
      };
    });

  const guardarRenegociacion = async ({ items, conIgv, margen, condicionPago, diasCredito, cuentaBancariaIds }) => {
    if (!cotizacionARenegociar) return;
    const payload = {
      conIgv,
      margen,
      condicionPago,
      diasCredito,
      cuentaBancariaIds,
      items: items.map((i) => ({
        productoId: i.productoId,
        panelId: i.panelId || null,
        servicioNetwiseId: i.servicioNetwiseId || null,
        nombre: i.nombre || null,
        cantidad: i.cantidad,
        medida: i.medida || 1,
        medidaAncho: i.medidaAncho || null,
        medidaAlto: i.medidaAlto || null,
        precio: i.precio,
        descripcion: i.descripcion,
        adicionales: i.adicionales.map((a) => ({
          id: a.id,
          nombre: a.nombre,
          precio: a.precio,
          seleccionado: a.seleccionado,
        })),
      })),
    };
    try {
      await renegociarCotizacion(cotizacionARenegociar.id, payload);
      setCotizacionARenegociar(null);
      cargarCotizaciones();
    } catch (error) {
      console.error("Error renegociando cotización:", error);
      showToast(error.response?.data?.message ?? "Error al re-enviar la cotización");
    }
  };

  const handlePreview = (cotizacion) => setSelectedCotizacion(cotizacion);

  const confirmPdf = async () => {
    if (!selectedCotizacion) return;
    try {
      const cotizacionCompleta = await getCotizacionById(selectedCotizacion.id);
      await descargarPDFInteligente(cotizacionCompleta, token);
    } catch {
      showToast("Error obteniendo datos de la cotización");
    }
    setSelectedCotizacion(null);
  };

  return (
    <>
    {ToastNode}
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Cotizaciones<Ayuda pantalla="cotizaciones" /></h1>
          <p className={styles.subtitle}>{SUBTITULOS[modulo] || "Historial de cotizaciones emitidas"}</p>
        </div>
        <div className={styles.headerActions}>
          <button
            className={styles.btnOutline}
            onClick={() => setVista(vista === "cards" ? "tabla" : "cards")}
            title={vista === "cards" ? "Ver como tabla" : "Ver como tarjetas"}
          >
            {vista === "cards" ? <List size={18} /> : <LayoutGrid size={18} />}
            {vista === "cards" ? "Tabla" : "Tarjetas"}
          </button>
          <button className={styles.btnPrimary} onClick={() => setShowModal(true)}>
            <Plus size={18} /> Nueva Cotización
          </button>
        </div>
      </div>

      {vista === "cards" && (<>
      {/* Filtros por estado */}
      <div className={styles.filtros}>
        {ESTADOS.map((f) => (
          <button
            key={f}
            className={filtroEstado === f ? styles.active : ""}
            onClick={() => setFiltroEstado(f)}
          >
            {f === "TODAS" ? "Todas" : ESTADO_COTIZACION_META[f]?.label ?? f}
          </button>
        ))}
      </div>

      {/* Filtros de texto */}
      <div className={styles.filtrosAvanzados}>
        <input
          type="text"
          placeholder="Filtrar por cliente..."
          value={filtroCliente}
          onChange={(e) => setFiltroCliente(e.target.value)}
        />
        <input
          type="text"
          placeholder="Filtrar por vendedor..."
          value={filtroVendedor}
          onChange={(e) => setFiltroVendedor(e.target.value)}
        />
      </div>
      </>)}

      {/* ── Vista tarjetas ── */}
      {vista === "cards" && (
        filtradas.length === 0 ? (
          <div className={styles.emptyState}>
            <span className={styles.emptyIcon}>📋</span>
            <strong>Sin cotizaciones</strong>
            <span>No hay resultados para los filtros seleccionados.</span>
          </div>
        ) : (
        <div className={styles.lista}>
          {filtradas.map((c) => (
            <div key={c.id} className={styles.card}>
              <div className={styles.cardHeader}>
                <span className={styles.numero}>#{c.numero}</span>
                <EstadoBadge estado={c.estado} />
              </div>
              <div className={styles.cardBody}>
                <p className={styles.cliente}>{c.cliente.nombreComercial}</p>
                <p className={styles.total}>{fmt(c.total)}</p>
                <p className={styles.fecha}>{new Date(c.createdAt).toLocaleDateString("es-PE")}</p>
                <p className={styles.vendedor}>{c.usuario?.nombre}</p>
                {c.estado === "RENEGOCIACION" && c.respuestaComentario && (
                  <p className={styles.cardComentario}>"{c.respuestaComentario}"</p>
                )}
              </div>
              <div className={styles.cardActions}>
                <button className={styles.btnOutline} onClick={() => handlePreview(c)}>
                  Vista previa / PDF
                </button>
                {isAdmin && modulo === "outdoor" && c.estado === "APROBADA" && (
                  <button className={styles.btnOutline} onClick={() => setCotAConvertir(c)}>
                    Crear reserva
                  </button>
                )}
                {c.estado === "RENEGOCIACION" && (
                  <button
                    className={styles.btnDanger}
                    onClick={() => setCotizacionARenegociar(c)}
                  >
                    Re-enviar
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
        )
      )}

      {/* ── Vista tabla ── */}
      {vista === "tabla" && (
        <DataTable
          rows={filtradas}
          search={{ value: filtroCliente, onChange: setFiltroCliente, placeholder: "Filtrar por cliente…" }}
          filters={[
            {
              label: "Estado", value: filtroEstado, onChange: setFiltroEstado,
              options: ESTADOS.map((e) => ({ value: e, label: e === "TODAS" ? "Todos los estados" : ESTADO_COTIZACION_META[e]?.label ?? e })),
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
            { key: "numero", label: "Número", width: "130px", render: (c) => <div className={styles.numeroTabla}>{c.numero}</div> },
            { key: "cliente", label: "Cliente", render: (c) => <span className={styles.tdCliente}>{c.cliente.nombreComercial}</span> },
            { key: "vendedor", label: "Vendedor", width: "150px", render: (c) => <span className={styles.tdVendedor}>{c.usuario?.nombre}</span> },
            { key: "total", label: "Total", align: "right", width: "120px", render: (c) => <span className={styles.tdTotal}>{fmt(c.total)}</span> },
            {
              key: "estado", label: "Estado", width: "170px",
              render: (c) => (
                <>
                  <EstadoBadge estado={c.estado} />
                  {c.estado === "RENEGOCIACION" && c.respuestaComentario && (
                    <div className={styles.tdComentario}>"{c.respuestaComentario}"</div>
                  )}
                </>
              ),
            },
            {
              key: "fecha", label: "Fecha", width: "120px",
              render: (c) => (
                <>
                  <div>{new Date(c.createdAt).toLocaleDateString("es-PE")}</div>
                  <div className={dt.sub}>{new Date(c.createdAt).toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" })}</div>
                </>
              ),
            },
            {
              key: "acciones", label: "", width: "200px",
              render: (c) => (
                <div className={dt.actions}>
                  <button className={dt.actBtn} onClick={() => handlePreview(c)}>PDF</button>
                  {isAdmin && modulo === "outdoor" && c.estado === "APROBADA" && (
                    <button className={dt.actBtn} onClick={() => setCotAConvertir(c)}>Reserva</button>
                  )}
                  {c.estado === "RENEGOCIACION" && (
                    <button className={`${styles.btnDanger} ${styles.btnReenviar}`} onClick={() => setCotizacionARenegociar(c)}>
                      Re-enviar
                    </button>
                  )}
                </div>
              ),
            },
          ]}
        />
      )}

      {showModal && (
        <CotizacionModal
          modulo={modulo}
          onClose={() => setShowModal(false)}
          onSave={guardarCotizacion}
        />
      )}

      {cotAConvertir && (
        <ConvertirReservaModal
          cotizacion={cotAConvertir}
          onClose={() => setCotAConvertir(null)}
        />
      )}

      {cotizacionARenegociar && (
        <CotizacionModal
          modulo={modulo}
          onClose={() => setCotizacionARenegociar(null)}
          onSave={guardarRenegociacion}
          initialClienteId={String(cotizacionARenegociar.clienteId)}
          initialItems={buildModalItems(cotizacionARenegociar)}
          initialCondicion={{ condicionPago: cotizacionARenegociar.condicionPago, diasCredito: cotizacionARenegociar.diasCredito }}
          initialCuentaIds={Array.isArray(cotizacionARenegociar.cuentasBancarias) ? cotizacionARenegociar.cuentasBancarias.map((c) => c.id) : null}
          initialConIgv={cotizacionARenegociar.conIgv !== false}
          cotizacionId={cotizacionARenegociar.id}
          title="Re-enviar Cotización"
          saveLabel="Re-enviar Cotización"
        />
      )}

      {selectedCotizacion && (() => {
        const cot = selectedCotizacion;
        const total = cot.total || 0;
        const { valorVenta, igvMonto } = desglosarTotal(total, cot.conIgv);
        const fecha = new Date(cot.createdAt).toLocaleDateString("es-PE", { day: "2-digit", month: "long", year: "numeric" });
        const previewItems = (cot.items || []).map((item) => ({
          nombre: nombreItem(item),
          descripcion: item.descripcion,
          medidaAncho: item.medidaAncho,
          medidaAlto: item.medidaAlto,
          medida: item.medida,
          unidad: item.producto?.unidad || item.servicioNetwise?.unidad,
          cantidad: item.cantidad,
          precio: item.precio,
          subtotal: item.subtotal,
        }));
        return (
          <div className={styles.previewOverlay}>
            <div className={styles.previewModal}>
              <div className={styles.previewActions}>
                {cot.estado === "RENEGOCIACION" && (
                  <button
                    className={styles.btnEditar}
                    onClick={() => { setCotizacionARenegociar(cot); setSelectedCotizacion(null); }}
                  >
                    Editar y Re-enviar
                  </button>
                )}
                <button className={styles.btnDescargar} onClick={confirmPdf}>
                  <Download size={15} /> Descargar PDF
                </button>
                <button className={styles.btnCerrar} onClick={() => setSelectedCotizacion(null)}>
                  <X size={15} /> Cerrar
                </button>
              </div>
              {cot.respuestaComentario && (
                <div className={styles.comentarioCliente}>
                  <span className={styles.comentarioClienteLabel}>Mensaje del cliente:</span>
                  <p>"{cot.respuestaComentario}"</p>
                </div>
              )}

              {/* Timeline de estados */}
              {logCotizacion.length > 0 && (
                <div className={styles.timeline}>
                  <p className={styles.timelineTitle}>Historial de estados</p>
                  <div className={styles.timelineList}>
                    {logCotizacion.map((entry, i) => (
                      <div key={entry.id} className={styles.timelineItem}>
                        <div className={styles.timelineDot} />
                        {i < logCotizacion.length - 1 && <div className={styles.timelineLine} />}
                        <div className={styles.timelineContent}>
                          <div className={styles.timelineEstado}>
                            {entry.estadoAnterior
                              ? <><EstadoBadge estado={entry.estadoAnterior} /><span className={styles.timelineArrow}>→</span></>
                              : null}
                            <EstadoBadge estado={entry.estadoNuevo} />
                          </div>
                          <div className={styles.timelineMeta}>
                            <span>{entry.usuario?.nombre}</span>
                            <span className={styles.timelineFecha}>
                              {new Date(entry.createdAt).toLocaleDateString("es-PE", { day: "2-digit", month: "short", year: "numeric" })}
                              {" · "}
                              {new Date(entry.createdAt).toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" })}
                            </span>
                          </div>
                          {entry.comentario && (
                            <p className={styles.timelineComentario}>"{entry.comentario}"</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <CotizacionPDFPreview
                marca={cot.marca}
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
            </div>
          </div>
        );
      })()}
    </div>
    </>
  );
}
