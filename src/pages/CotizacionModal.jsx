import { useState, useEffect, useRef, useMemo } from "react";
import { getClientes } from "../api/clientes";
import { getProductos } from "../api/productos";
import { getServiciosNetwise } from "../api/serviciosNetwise";
import { UNIDADES_SERVICIO } from "../constants/netwise";
import { getPaneles } from "../api/paneles";
import { getMisAprobadas, crearSolicitud } from "../api/solicitudesMargen";
import styles from "./CotizacionModal.module.scss";
import { X, ChevronLeft, Eye, FileText, Trash2, Layers } from "lucide-react";
import CotizacionPDFPreview from "../coomponents/CotizacionPDFPreview";
import CuentasBancariasPicker from "../coomponents/CuentasBancariasPicker";
import SelectBuscable from "../coomponents/SelectBuscable";
import { cuentasSugeridas, getCuentasParaDocumentos } from "../api/cajaBancos";
import { MARGEN_MINIMO, IGV_RATE } from "../config/negocio";
import { soles } from "../utils/formato";
import { margenDeItems } from "../utils/margenCotizacion";

const nombreProducto = (p) => p?.nombre || p?.servicio || p?.material || "(sin nombre)";

const fmt = (v) =>
  soles(v ?? 0);

// ── Input decimal: type="text" con teclado numérico — acepta coma o punto ──
function DecimalInput({ value, onChange, className, disabled, min = 0.01, placeholder }) {
  const [raw, setRaw] = useState(() => (value != null ? String(value) : ""));
  const isFocused = useRef(false);

  // Sincroniza el texto con el valor externo mientras el campo no tiene foco.
  useEffect(() => {
    if (!isFocused.current) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setRaw(value != null ? String(value) : "");
    }
  }, [value]);

  return (
    <input
      type="text"
      inputMode="decimal"
      value={raw}
      placeholder={placeholder}
      disabled={disabled}
      className={className}
      onChange={(e) => setRaw(e.target.value.replace(/[^0-9.,]/g, ""))}
      onFocus={() => { isFocused.current = true; }}
      onBlur={() => {
        isFocused.current = false;
        const num = Math.max(min, parseFloat(raw.replace(",", ".")) || min);
        setRaw(String(num));
        onChange(num);
      }}
    />
  );
}

export default function CotizacionModal({ onClose, onSave, initialClienteId, initialItems, initialCondicion, initialCuentaIds = null, initialConIgv = true, title, saveLabel, modulo, cotizacionId }) {
  // Netwise: servicios del catálogo Netwise a precio de lista (sin margen,
  // medidas ni adicionales).
  const esNetwise = modulo === "netwise";
  const mostrarProductos = modulo !== "outdoor";
  const mostrarOutdoor = modulo !== "btl" && !esNetwise;
  const etiqueta = esNetwise ? "servicio" : "producto";

  // Identifica esta cotización para las aprobaciones de margen: si ya existe
  // (renegociación) se usa su id real; si es nueva, se genera un token de
  // borrador que vive solo mientras el modal está abierto, para que una
  // aprobación no se filtre a otra cotización del mismo cliente.
  const [borradorId] = useState(() => (cotizacionId ? null : crypto.randomUUID()));

  const [clientes, setClientes] = useState([]);
  const [productos, setProductos] = useState([]);
  const [paneles, setPaneles] = useState([]);
  const [clienteId, setClienteId] = useState(initialClienteId || "");
  const [items, setItems] = useState(initialItems || []);
  const [showPreview, setShowPreview] = useState(false);
  const [busquedaProducto, setBusquedaProducto] = useState("");
  const [categoriaFiltro, setCategoriaFiltro] = useState("TODOS");
  const [mostrarModalProductos, setMostrarModalProductos] = useState(false);

  // Outdoor
  const [panelSelId, setPanelSelId] = useState("");
  const [mesesAlquiler, setMesesAlquiler] = useState(1);
  const [inclProduccion, setInclProduccion] = useState(true);
  const [inclInstalacion, setInclInstalacion] = useState(true);

  // IGV
  const [conIgv, setConIgv] = useState(initialConIgv);
  // Condición de pago: se precarga con la del cliente y se puede cambiar.
  const [condicionPago, setCondicionPago] = useState(initialCondicion?.condicionPago || "CONTADO");
  const [diasCredito, setDiasCredito] = useState(initialCondicion?.diasCredito ?? "");
  // Cuentas para el pago impresas en el PDF: mientras no se toquen, las sugeridas
  // (soles y, si el total pasa de S/ 700, la de detracciones).
  const [cuentasEmpresa, setCuentasEmpresa] = useState(null);
  const [cuentaIdsElegidas, setCuentaIdsElegidas] = useState(initialCuentaIds);

  // Margen: al re-enviar se parte del que tenía la cotización. Si no se puede
  // recuperar (cambió el catálogo), empieza en el mínimo y se avisa.
  const [margenOriginal] = useState(() => (cotizacionId && !esNetwise ? margenDeItems(initialItems || []) : null));
  const margenPerdido = Boolean(cotizacionId) && !esNetwise && margenOriginal === null;
  const [margen, setMargen] = useState(esNetwise ? 0 : margenOriginal ?? MARGEN_MINIMO);
  const margenBajoMinimo = !esNetwise && margen < MARGEN_MINIMO;

  // Solicitud de margen reducido
  const [aprobaciones, setAprobaciones] = useState([]);
  const [mostrarFormSolicitud, setMostrarFormSolicitud] = useState(false);
  const [comentarioSolicitud, setComentarioSolicitud] = useState("");
  const [enviandoSolicitud, setEnviandoSolicitud] = useState(false);
  const [solicitudEnviada, setSolicitudEnviada] = useState(false);
  const [verificando, setVerificando] = useState(false);

  useEffect(() => {
    getClientes().then(setClientes);
    getCuentasParaDocumentos().then(setCuentasEmpresa).catch(() => setCuentasEmpresa(null));
    if (esNetwise) {
      getServiciosNetwise().then((lista) => setProductos(lista.map((sv) => ({
        id: sv.id,
        nombre: sv.nombre,
        categoria: sv.categoria,
        precio_final: sv.precio,
        unidad: UNIDADES_SERVICIO[sv.unidad] ?? sv.unidad,
        tipoMedida: "UNIDAD",
        adicionales: [],
        descripcion: sv.descripcion || "",
        esServicio: true,
      })))).catch(() => setProductos([]));
    } else if (mostrarProductos) getProductos().then(setProductos);
    if (mostrarOutdoor) getPaneles().then((data) => setPaneles(data.filter((p) => p.activo))).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Las aprobaciones de margen son por cotización (cliente + cotizacionId o
  // borradorId) — se recargan si cambia el cliente, para que la aprobación
  // de una cotización no se aplique por error a otra.
  useEffect(() => {
    if (esNetwise) return;
    getMisAprobadas({ clienteId, cotizacionId, borradorId }).then(setAprobaciones).catch(() => setAprobaciones([]));
  }, [clienteId, cotizacionId, borradorId, esNetwise]);

  const margenAprobado = aprobaciones.length > 0
    ? Math.min(...aprobaciones.map((s) => s.margenSolicitado))
    : null;

  const margenPermitido = margenAprobado !== null && margen >= margenAprobado;
  const puedeGuardar = !margenBajoMinimo || margenPermitido;

  // ── Categorías únicas (para chips de filtro) ──────────────────────────────
  const categorias = useMemo(() => {
    const cats = [...new Set(productos.map((p) => p.categoria || "GENERAL"))].sort();
    return ["TODOS", ...cats];
  }, [productos]);

  const contPorCategoria = useMemo(() => {
    const m = {};
    productos.forEach((p) => { const c = p.categoria || "GENERAL"; m[c] = (m[c] || 0) + 1; });
    return m;
  }, [productos]);

  const productosFiltrados = useMemo(() => productos.filter((p) => {
    const matchTexto = !busquedaProducto ||
      nombreProducto(p).toLowerCase().includes(busquedaProducto.toLowerCase());
    const matchCategoria = categoriaFiltro === "TODOS" || (p.categoria || "GENERAL") === categoriaFiltro;
    return matchTexto && matchCategoria;
  }), [productos, busquedaProducto, categoriaFiltro]);

  // ── Recalcula precios manteniendo medida/dimensiones actuales ──────────────
  const recalcularItems = (nuevoMargen, prevItems) =>
    prevItems.map((item) => {
      const sumaAdicionales = item.adicionales
        .filter((a) => a.seleccionado)
        .reduce((acc, a) => acc + Number(a.precio), 0);
      const precioBase = parseFloat((item.precio_final * (item.medida || 1) + sumaAdicionales).toFixed(2));
      const precio = parseFloat((precioBase * (1 + nuevoMargen / 100)).toFixed(2));
      return {
        ...item,
        precioBase,
        precio,
        subtotalBase: parseFloat((precioBase * item.cantidad).toFixed(2)),
        subtotal: parseFloat((precio * item.cantidad).toFixed(2)),
      };
    });

  const handleMargenChange = (num) => {
    setMargen(num);
    setItems((prev) => recalcularItems(num, prev));
  };

  // ── Helpers de recalculo de precios por item ───────────────────────────────
  const _recalcItem = (item, nuevoMargen) => {
    const sumaAdicionales = item.adicionales
      .filter((a) => a.seleccionado)
      .reduce((acc, a) => acc + Number(a.precio), 0);
    const precioBase = parseFloat((item.precio_final * (item.medida || 1) + sumaAdicionales).toFixed(2));
    const precio = parseFloat((precioBase * (1 + nuevoMargen / 100)).toFixed(2));
    return {
      ...item,
      precioBase,
      precio,
      subtotalBase: parseFloat((precioBase * item.cantidad).toFixed(2)),
      subtotal: parseFloat((precio * item.cantidad).toFixed(2)),
    };
  };

  // ── Agregar producto ───────────────────────────────────────────────────────
  const agregarProducto = (producto) => {
    const tipoMedida = producto.tipoMedida || "UNIDAD";
    const medidaAncho = 1;
    const medidaAlto = 1;
    const medida = tipoMedida === "AREA" ? medidaAncho * medidaAlto : 1;
    const precioBase = parseFloat((producto.precio_final * medida).toFixed(2));
    const precio = parseFloat((precioBase * (1 + margen / 100)).toFixed(2));
    setItems((prev) => [
      ...prev,
      {
        productoId: producto.esServicio ? null : producto.id,
        servicioNetwiseId: producto.esServicio ? producto.id : null,
        nombre: nombreProducto(producto),
        precio_final: producto.precio_final,
        unidad: producto.unidad || "",
        tipoMedida,
        medida,
        medidaAncho: producto.esServicio ? null : medidaAncho,
        medidaAlto: producto.esServicio ? null : medidaAlto,
        precioBase,
        precio,
        cantidad: 1,
        descripcion: producto.descripcion || "",
        subtotalBase: precioBase,
        subtotal: precio,
        adicionales:
          producto.adicionales?.map((a) => ({
            id: a.id,
            nombre: a.nombre,
            seleccionado: false,
            precio: a.precio,
          })) || [],
      },
    ]);
  };

  const eliminarProducto = (idx) => setItems((prev) => prev.filter((_, i) => i !== idx));

  // ── Agregar panel outdoor (1-3 ítems) ────────────────────────────────────
  const agregarPanel = () => {
    const panel = paneles.find((p) => String(p.id) === String(panelSelId));
    if (!panel) return;
    const nuevos = [];

    const mkItem = (nombre, precio, cantidad, descripcion, panelId) => ({
      panelId,
      productoId: null,
      nombre,
      precio_final: precio,
      unidad: "",
      tipoMedida: "UNIDAD",
      medida: 1,
      medidaAncho: null,
      medidaAlto: null,
      precioBase: precio,
      precio: parseFloat((precio * (1 + margen / 100)).toFixed(2)),
      cantidad,
      descripcion,
      subtotalBase: parseFloat((precio * cantidad).toFixed(2)),
      subtotal: parseFloat((precio * (1 + margen / 100) * cantidad).toFixed(2)),
      adicionales: [],
      esOutdoor: true,
    });

    nuevos.push(mkItem(
      `Alquiler ${panel.codigo} — ${panel.nombre}`,
      panel.precioMes,
      mesesAlquiler,
      `${panel.ubicacion} · ${panel.ancho} × ${panel.alto} m`,
      panel.id,
    ));
    if (inclProduccion && panel.costoProduccion > 0) {
      nuevos.push(mkItem(`Producción ${panel.codigo}`, panel.costoProduccion, 1, "", panel.id));
    }
    if (inclInstalacion && panel.costoInstalacion > 0) {
      nuevos.push(mkItem(`Instalación ${panel.codigo}`, panel.costoInstalacion, 1, "", panel.id));
    }

    setItems((prev) => [...prev, ...nuevos]);
    setPanelSelId("");
    setMesesAlquiler(1);
    setInclProduccion(true);
    setInclInstalacion(true);
  };

  // ── Adicionales ────────────────────────────────────────────────────────────
  const toggleAdicional = (idx, j, checked) => {
    setItems((prev) => {
      const next = prev.map((item, i) => i !== idx ? item : { ...item });
      next[idx].adicionales = next[idx].adicionales.map((a, k) =>
        k !== j ? a : { ...a, seleccionado: checked }
      );
      return prev.map((item, i) => i !== idx ? item : _recalcItem(next[idx], margen));
    });
  };

  // ── Dimensiones AREA (ancho × alto) ───────────────────────────────────────
  const actualizarDimension = (idx, dim, value) => {
    setItems((prev) => {
      const next = [...prev];
      const item = { ...next[idx] };
      if (dim === "ancho") item.medidaAncho = value;
      else item.medidaAlto = value;
      item.medida = parseFloat(((item.medidaAncho || 1) * (item.medidaAlto || 1)).toFixed(6));
      next[idx] = _recalcItem(item, margen);
      return next;
    });
  };

  // ── Medida simple (LINEAL / PESO) ─────────────────────────────────────────
  const actualizarMedida = (idx, value) => {
    setItems((prev) => {
      const next = [...prev];
      next[idx] = _recalcItem({ ...next[idx], medida: value }, margen);
      return next;
    });
  };

  // ── Descripción / glosa libre por item ────────────────────────────────────
  const actualizarDescripcion = (idx, value) => {
    setItems((prev) => prev.map((item, i) => i !== idx ? item : { ...item, descripcion: value }));
  };

  // ── Cantidad (piezas) ─────────────────────────────────────────────────────
  const actualizarCantidad = (idx, value) => {
    setItems((prev) => {
      const next = [...prev];
      const item = { ...next[idx], cantidad: value };
      item.subtotalBase = parseFloat((item.precioBase * value).toFixed(2));
      item.subtotal = parseFloat((item.precio * value).toFixed(2));
      next[idx] = item;
      return next;
    });
  };

  // ── Totales ────────────────────────────────────────────────────────────────
  const totalBase = parseFloat(items.reduce((s, i) => s + (i.subtotalBase ?? i.subtotal), 0).toFixed(2));
  const margenMonto = parseFloat((totalBase * margen / 100).toFixed(2));
  const valorVenta = parseFloat((totalBase + margenMonto).toFixed(2));
  const igvMonto = parseFloat((conIgv ? valorVenta * IGV_RATE : 0).toFixed(2));
  const totalFinal = parseFloat((valorVenta + igvMonto).toFixed(2));

  const cuentaIds = cuentaIdsElegidas ?? (cuentasEmpresa ? cuentasSugeridas(cuentasEmpresa, { moneda: "PEN", conDetraccion: totalFinal > 700 }) : []);

  const abrirVistaPrevia = () => {
    if (!clienteId || items.length === 0) {
      alert(`Selecciona un cliente y agrega al menos un ${etiqueta}`);
      return;
    }
    setShowPreview(true);
  };

  const handleSave = () => {
    if (!clienteId) {
      alert("Selecciona un cliente.");
      return;
    }
    if (items.length === 0) {
      alert(`Agrega al menos un ${etiqueta}.`);
      return;
    }
    if (margen < 0) {
      alert("El margen no puede ser negativo.");
      return;
    }
    const dias = Number(diasCredito);
    if (condicionPago === "CREDITO" && !(Number.isInteger(dias) && dias >= 1 && dias <= 365)) {
      alert("Indica los días de crédito (1 a 365).");
      return;
    }
    onSave({
      clienteId, items, margen, conIgv, borradorId, condicionPago, diasCredito: condicionPago === "CREDITO" ? dias : null,
      // Sin catálogo (no se pudo cargar) no se envía: el backend usa las sugeridas.
      cuentaBancariaIds: cuentasEmpresa ? cuentaIds : undefined,
    });
    onClose();
  };

  const verificarAprobacion = async () => {
    setVerificando(true);
    try {
      const data = await getMisAprobadas({ clienteId, cotizacionId, borradorId });
      setAprobaciones(data);
    } catch {
      // silencioso
    } finally {
      setVerificando(false);
    }
  };

  const enviarSolicitud = async () => {
    if (!clienteId) {
      alert("Selecciona un cliente antes de solicitar el margen.");
      return;
    }
    if (!comentarioSolicitud.trim()) {
      alert("Escribe un comentario para justificar el margen reducido.");
      return;
    }
    setEnviandoSolicitud(true);
    try {
      await crearSolicitud({ margenSolicitado: margen, comentario: comentarioSolicitud, clienteId, cotizacionId, borradorId });
      setSolicitudEnviada(true);
      setMostrarFormSolicitud(false);
      setComentarioSolicitud("");
    } catch (err) {
      alert(err.response?.data?.message || "Error enviando la solicitud.");
    } finally {
      setEnviandoSolicitud(false);
    }
  };

  // ── Celda de dimensiones en tabla interna ──────────────────────────────────
  const renderMedidaCell = (item, idx) => {
    if (!item.tipoMedida || item.tipoMedida === "UNIDAD") {
      return <span className={styles.medidaNA}>—</span>;
    }
    if (item.tipoMedida === "AREA") {
      const area = parseFloat(((item.medidaAncho || 1) * (item.medidaAlto || 1)).toFixed(4));
      return (
        <div className={styles.medidaAreaCell}>
          <DecimalInput
            value={item.medidaAncho || 1}
            onChange={(v) => actualizarDimension(idx, "ancho", v)}
            className={styles.inputMedida}
            placeholder="Ancho"
          />
          <span className={styles.medidaSep}>×</span>
          <DecimalInput
            value={item.medidaAlto || 1}
            onChange={(v) => actualizarDimension(idx, "alto", v)}
            className={styles.inputMedida}
            placeholder="Alto"
          />
          {item.unidad && <span className={styles.unidadLabel}>{item.unidad}</span>}
          <span className={styles.medidaResult}>= {area} por pieza</span>
        </div>
      );
    }
    return (
      <div className={styles.medidaCell}>
        <DecimalInput
          value={item.medida || 1}
          onChange={(v) => actualizarMedida(idx, v)}
          className={styles.inputMedida}
        />
        {item.unidad
          ? <span className={styles.unidadLabel}>{item.unidad} por pieza</span>
          : <span className={styles.unidadLabel}>por pieza</span>
        }
      </div>
    );
  };

  return (
    <div className={styles.wizardOverlay}>
      <div className={styles.wizardCard}>
        <div className={styles.wizardHeader}>
          <h2 className={styles.wizardTitle}>{title || "Nueva Cotización"}</h2>
          <button className={styles.btnClose} onClick={onClose} type="button" title="Cerrar">
            <X size={20} />
          </button>
        </div>

        {!showPreview ? (
          <div className={styles.formModalBody}>
            {/* Cliente */}
            <div className={styles.formField}>
              <label>Cliente</label>
            <select
              value={clienteId}
              onChange={(e) => {
                setClienteId(e.target.value);
                const c = clientes.find((x) => String(x.id) === e.target.value);
                setCondicionPago(c?.condicionPago || "CONTADO");
                setDiasCredito(c?.diasCredito ?? "");
              }}
            >
              <option value="">Selecciona cliente</option>
              {clientes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombreComercial}
                </option>
              ))}
            </select>
            </div>

            {/* Condición de pago (por defecto la del cliente) */}
            <div className={styles.condicionRow}>
              <div className={`${styles.formField} ${styles.fieldCondicion}`}>
                <label>Condición de pago</label>
                <select
                  value={condicionPago}
                  onChange={(e) => {
                    setCondicionPago(e.target.value);
                    if (e.target.value === "CREDITO" && !diasCredito) setDiasCredito(30);
                  }}
                >
                  <option value="CONTADO">Contado</option>
                  <option value="CREDITO">Crédito</option>
                </select>
              </div>
              {condicionPago === "CREDITO" && (
                <div className={`${styles.formField} ${styles.fieldDias}`}>
                  <label>Días de crédito</label>
                  <input type="number" min="1" max="365" value={diasCredito} onChange={(e) => setDiasCredito(e.target.value)} />
                </div>
              )}
            </div>

            <CuentasBancariasPicker cuentas={cuentasEmpresa} value={cuentaIds} onChange={setCuentaIdsElegidas} />

            {/* Margen de rentabilidad (Netwise cotiza a precio de lista) */}
            {!esNetwise && (
            <div className={styles.margenRow}>
              <label className={styles.margenLabel}>
                Margen de rentabilidad
              </label>
              <div className={styles.margenInputGroup}>
                <DecimalInput
                  value={margen}
                  onChange={handleMargenChange}
                  min={0}
                  className={`${styles.margenInput} ${margenBajoMinimo && !margenPermitido ? styles.margenInputError : ""}`}
                />
                <span className={styles.margenSuffix}>%</span>
                {margenBajoMinimo && margenPermitido && (
                  <span className={styles.margenOk}>Aprobado</span>
                )}
                {margenBajoMinimo && !margenPermitido && (
                  <span className={styles.margenWarn}>mínimo {MARGEN_MINIMO}%</span>
                )}
                {!margenBajoMinimo && (
                  <span className={styles.margenOk}>OK</span>
                )}
              </div>
            </div>
            )}

            {margenPerdido && (
              <div className={styles.margenAlerta}>
                <div className={styles.margenAlertaTexto}>
                  <strong>Revisa el margen y el total</strong>
                  <p>Los precios del catálogo cambiaron desde que se hizo esta cotización y no se pudo recuperar su margen.</p>
                </div>
              </div>
            )}

            {/* Banner de margen bajo (no aprobado) */}
            {margenBajoMinimo && !margenPermitido && (
              <div className={styles.margenAlerta}>
                <div className={styles.margenAlertaTexto}>
                  <strong>Margen por debajo del mínimo ({MARGEN_MINIMO}%)</strong>
                  {margenAprobado !== null && (
                    <p>Tienes aprobación para usar hasta {margenAprobado}% de margen.</p>
                  )}
                  {solicitudEnviada ? (
                    <div className={styles.solicitudEnviadaRow}>
                      <p className={styles.solicitudEnviada}>
                        Solicitud enviada. Espera la aprobación del administrador.
                      </p>
                      <button
                        className={styles.btnVerificar}
                        onClick={verificarAprobacion}
                        disabled={verificando}
                      >
                        {verificando ? "Verificando…" : "Verificar aprobación"}
                      </button>
                    </div>
                  ) : !mostrarFormSolicitud ? (
                    <button
                      className={styles.btnSolicitar}
                      onClick={() => setMostrarFormSolicitud(true)}
                    >
                      Solicitar Margen
                    </button>
                  ) : (
                    <div className={styles.formSolicitud}>
                      <p className={styles.formSolicitudLabel}>
                        Solicitar margen de <strong>{margen}%</strong> — explica el motivo:
                      </p>
                      <textarea
                        className={styles.textareaSolicitud}
                        placeholder="Ej: Cliente licitación pública, precio de mercado competitivo..."
                        value={comentarioSolicitud}
                        onChange={(e) => setComentarioSolicitud(e.target.value)}
                        rows={3}
                      />
                      <div className={styles.formSolicitudActions}>
                        <button
                          className={styles.btnCancelarSolicitud}
                          onClick={() => { setMostrarFormSolicitud(false); setComentarioSolicitud(""); }}
                        >
                          Cancelar
                        </button>
                        <button
                          className={styles.btnEnviarSolicitud}
                          onClick={enviarSolicitud}
                          disabled={enviandoSolicitud}
                        >
                          {enviandoSolicitud ? "Enviando..." : "Enviar solicitud"}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Banner de margen aprobado */}
            {margenBajoMinimo && margenPermitido && (
              <div className={styles.margenAprobado}>
                Margen de <strong>{margenAprobado}%</strong> aprobado por el administrador
              </div>
            )}

            {/* IGV Toggle */}
            <div className={styles.igvRow}>
              <span className={styles.igvLabel}>IGV (18%)</span>
              <label className={`${styles.toggle} ${conIgv ? styles.toggleOn : ""}`}>
                <input type="checkbox" checked={conIgv} onChange={(e) => setConIgv(e.target.checked)} />
                <span className={styles.toggleTrack}><span className={styles.toggleThumb} /></span>
              </label>
              <span className={conIgv ? styles.igvBadge : styles.igvBadgeSin}>
                {conIgv ? "Precios con IGV" : "Precios sin IGV"}
              </span>
            </div>

            {/* ── Sección Outdoor ─────────────────────────────────────── */}
            {mostrarOutdoor && paneles.length > 0 && (
              <div className={styles.outdoorSection}>
                <div className={styles.outdoorHeader}>
                  <Layers size={15} />
                  <span>Agregar panel outdoor</span>
                </div>
                <div className={styles.outdoorForm}>
                  <SelectBuscable
                    className={styles.outdoorSelect}
                    value={panelSelId}
                    onChange={(v) => setPanelSelId(v == null ? "" : String(v))}
                    emptyLabel="Selecciona panel…"
                    placeholder="Escribe código o nombre del panel…"
                    ariaLabel="Panel outdoor"
                    options={paneles.map((p) => ({
                      value: p.id,
                      label: `${p.codigo} — ${p.nombre} (${p.ancho}×${p.alto}m · ${fmt(p.precioMes)}/mes)`,
                      searchText: `${p.codigo} ${p.nombre}`,
                    }))}
                  />

                  <div className={styles.outdoorMeses}>
                    <label>Meses</label>
                    <input
                      type="number"
                      min="1"
                      value={mesesAlquiler}
                      onChange={(e) => setMesesAlquiler(Math.max(1, Number(e.target.value)))}
                      className={styles.outdoorMesesInput}
                    />
                  </div>

                  <div className={styles.outdoorChecks}>
                    <label className={styles.outdoorCheck}>
                      <input
                        type="checkbox"
                        checked={inclProduccion}
                        onChange={(e) => setInclProduccion(e.target.checked)}
                      />
                      Producción
                    </label>
                    <label className={styles.outdoorCheck}>
                      <input
                        type="checkbox"
                        checked={inclInstalacion}
                        onChange={(e) => setInclInstalacion(e.target.checked)}
                      />
                      Instalación
                    </label>
                  </div>

                  <button
                    type="button"
                    className={styles.outdoorBtn}
                    onClick={agregarPanel}
                    disabled={!panelSelId}
                  >
                    + Agregar
                  </button>
                </div>
              </div>
            )}

            {/* Buscar y agregar producto */}
            {mostrarProductos && (
              <div className={styles.productosSelectorHeader}>
                <label className={styles.selectorLabel}>
                  Agregar {etiqueta}
                </label>
                <button
                  type="button"
                  className={styles.buscadorButton}
                  onClick={() => setMostrarModalProductos(true)}
                >
                  {esNetwise ? "Buscar servicios" : "Buscar productos"}
                </button>
              </div>
            )}

            {mostrarProductos && mostrarModalProductos && (
              <div
                className={styles.productosOverlay}
                onClick={(e) => { if (e.target === e.currentTarget) setMostrarModalProductos(false); }}
              >
                <div className={styles.productosModal}>
                  <div className={styles.productosModalHeader}>
                    <h3>Seleccionar {etiqueta}</h3>
                    <button className={styles.btnClose} onClick={() => setMostrarModalProductos(false)} type="button" title="Cerrar">
                      <X size={20} />
                    </button>
                  </div>

                  <div className={styles.productosModalBody}>
                    <div className={styles.catFiltros}>
                      {categorias.map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          className={`${styles.catChip} ${categoriaFiltro === cat ? styles.catChipActive : ""}`}
                          onClick={() => setCategoriaFiltro(cat)}
                        >
                          {cat}
                          {cat !== "TODOS" && (
                            <span className={styles.catCount}>{contPorCategoria[cat] ?? 0}</span>
                          )}
                        </button>
                      ))}
                    </div>

                    <div className={styles.buscadorWrap}>
                      <span className={styles.buscadorIcon}>⌕</span>
                      <input
                        className={styles.buscadorInput}
                        placeholder={`Buscar${categoriaFiltro !== "TODOS" ? ` en ${categoriaFiltro}` : ` ${etiqueta}`}…`}
                        value={busquedaProducto}
                        onChange={(e) => setBusquedaProducto(e.target.value)}
                      />
                      {busquedaProducto && (
                        <button
                          type="button"
                          className={styles.buscadorClear}
                          onClick={() => setBusquedaProducto("")}
                        >✕</button>
                      )}
                    </div>

                    <div className={styles.dropdown}>
                      {productosFiltrados.length === 0 ? (
                        <p className={styles.noResultsInline}>
                          Sin resultados{busquedaProducto ? ` para "${busquedaProducto}"` : ""}
                        </p>
                      ) : (
                        productosFiltrados.slice(0, 12).map((p) => {
                          const unidadLabel = p.esServicio
                            ? (p.unidad || "servicio").toLowerCase()
                            : (!p.tipoMedida || p.tipoMedida === "UNIDAD")
                            ? "pza"
                            : p.unidad || (p.tipoMedida === "AREA" ? "m²" : p.tipoMedida.toLowerCase());
                          const precioConMargen = parseFloat((Number(p.precio_final) * (1 + margen / 100)).toFixed(2));
                          return (
                            <button
                              key={p.id}
                              className={styles.dropdownItem}
                              onClick={() => agregarProducto(p)}
                              type="button"
                            >
                              <div className={styles.dropdownItemInfo}>
                                <span className={styles.dropdownItemNombre}>{nombreProducto(p)}</span>
                                <div className={styles.dropdownBadges}>
                                  {p.categoria && (
                                    <span className={styles.badgeCat}>{p.categoria}</span>
                                  )}
                                  {p.tipoMedida && p.tipoMedida !== "UNIDAD" && (
                                    <span className={styles.badgeTipo}>{unidadLabel}</span>
                                  )}
                                </div>
                              </div>
                              <span className={styles.dropdownPrice}>
                                {fmt(precioConMargen)}
                                <span className={styles.dropdownUnit}> / {unidadLabel}</span>
                              </span>
                            </button>
                          );
                        })
                      )}
                      {productosFiltrados.length > 12 && (
                        <p className={styles.dropdownMore}>
                          +{productosFiltrados.length - 12} más — refina la búsqueda
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Tabla interna */}
            {items.length > 0 && (
              <>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>
                        {esNetwise ? "Servicio" : "Producto"}
                        <div className={styles.thHint}>{esNetwise ? "nombre · detalle" : "nombre · notas"}</div>
                      </th>
                      {!esNetwise && (
                        <th>
                          Dimensiones
                          <div className={styles.thHint}>tamaño de cada pieza</div>
                        </th>
                      )}
                      <th>
                        Cant.
                        <div className={styles.thHint}>{esNetwise ? "unidades" : "piezas"}</div>
                      </th>
                      <th>
                        Precio
                        <div className={styles.thHint}>{esNetwise ? "por unidad" : "base / pieza"}</div>
                      </th>
                      <th>Subtotal</th>
                      {!esNetwise && <th>Adicionales</th>}
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item, idx) => (
                      <tr key={idx}>
                        <td>
                          <div className={styles.productoCell}>
                            <span className={styles.productoNombre}>{item.nombre}</span>
                            <input
                              type="text"
                              className={styles.inputDescripcion}
                              placeholder={esNetwise ? "Detalle del servicio (opcional)…" : "Notas (opcional)…"}
                              value={item.descripcion || ""}
                              onChange={(e) => actualizarDescripcion(idx, e.target.value)}
                            />
                          </div>
                        </td>
                        {!esNetwise && <td>{renderMedidaCell(item, idx)}</td>}
                        <td>
                          <DecimalInput
                            value={item.cantidad}
                            onChange={(v) => actualizarCantidad(idx, v)}
                            className={styles.inputCantidad}
                          />
                        </td>
                        <td>{fmt(item.precioBase)}</td>
                        <td>{fmt(item.subtotalBase)}</td>
                        {!esNetwise && <td>
                          {item.adicionales.map((a, j) => (
                            <label key={a.id} className={styles.checkbox}>
                              <input
                                type="checkbox"
                                checked={a.seleccionado}
                                onChange={(e) => toggleAdicional(idx, j, e.target.checked)}
                              />
                              {a.nombre} (+{fmt(a.precio)})
                            </label>
                          ))}
                        </td>}
                        <td>
                          <button className={styles.btnDelete} onClick={() => eliminarProducto(idx)} title="Quitar">
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className={styles.resumenFinanciero}>
                  <div className={styles.resumenFila}>
                    <span>Subtotal base</span>
                    <span>{fmt(totalBase)}</span>
                  </div>
                  {!esNetwise && (
                    <div className={`${styles.resumenFila} ${styles.resumenMargen}`}>
                      <span>Rentabilidad ({margen}%)</span>
                      <span>+ {fmt(margenMonto)}</span>
                    </div>
                  )}
                  {conIgv && (
                    <>
                      <div className={`${styles.resumenFila} ${styles.resumenValorVenta}`}>
                        <span>Valor de venta</span>
                        <span>{fmt(valorVenta)}</span>
                      </div>
                      <div className={`${styles.resumenFila} ${styles.resumenIgv}`}>
                        <span>IGV (18%)</span>
                        <span>+ {fmt(igvMonto)}</span>
                      </div>
                    </>
                  )}
                  <div className={`${styles.resumenFila} ${styles.resumenTotal}`}>
                    <span>{conIgv ? "Total con IGV" : "Total sin IGV"}</span>
                    <span>{fmt(totalFinal)}</span>
                  </div>
                </div>
              </>
            )}

            <div className={`${styles.wizardActions} ${styles.accionesFlush}`}>
              <button className={styles.btnGhost} onClick={onClose}>
                <X size={15} /> Cancelar
              </button>
              <button
                className={styles.btnPrimary}
                onClick={abrirVistaPrevia}
                disabled={!puedeGuardar || items.length === 0 || !clienteId}
                title={!puedeGuardar ? "Margen por debajo del mínimo. Solicita aprobación." : undefined}
              >
                <Eye size={15} /> Vista Previa
              </button>
            </div>
          </div>
        ) : (() => {
          const clienteObj = clientes.find((c) => String(c.id) === String(clienteId));
          const fechaFmt = new Date().toLocaleDateString("es-PE", { day: "2-digit", month: "long", year: "numeric" });
          const previewItems = items.map((item) => ({
            nombre: item.nombre,
            descripcion: item.descripcion ||
              item.adicionales?.filter((a) => a.seleccionado).map((a) => `con ${a.nombre}`).join(", "),
            medidaAncho: item.medidaAncho,
            medidaAlto: item.medidaAlto,
            medida: item.medida,
            unidad: item.unidad,
            cantidad: item.cantidad,
            precio: item.precio,
            subtotal: item.subtotal,
          }));
          return (
            <>
              <CotizacionPDFPreview
                marca={esNetwise ? "NETWISE" : undefined}
                numero={null}
                fecha={fechaFmt}
                estado={null}
                cliente={clienteObj}
                conIgv={conIgv}
                items={previewItems}
                valorVenta={valorVenta}
                igvMonto={igvMonto}
                total={totalFinal}
              />
              <div className={styles.wizardActions}>
                <button className={styles.btnGhost} onClick={() => setShowPreview(false)}>
                  <ChevronLeft size={15} /> Volver
                </button>
                <button className={styles.btnPrimary} onClick={handleSave}>
                  <FileText size={15} /> {saveLabel || "Generar Cotización"}
                </button>
              </div>
            </>
          );
        })()}
      </div>
    </div>
  );
}
