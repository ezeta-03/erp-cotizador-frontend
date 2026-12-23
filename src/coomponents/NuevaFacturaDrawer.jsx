import { useEffect, useMemo, useState } from "react";
import { Plus, Search, Trash2 } from "lucide-react";
import { Button, Drawer, Field } from "../components/ui";
import {
  consultarDocumento, emitirComprobanteManual, getBorradorCotizacion, getOpcionesComprobante, getTipoCambio,
} from "../api/comprobantes";
import { IGV_RATE } from "../config/negocio";
import { r2, totalesDe } from "../utils/importes";
import { ajustarCuentaDetraccion, cuentasSugeridas, getCuentasParaDocumentos } from "../api/cajaBancos";
import CuentasBancariasPicker from "./CuentasBancariasPicker";
import { monto, soles } from "../utils/formato";
import fd from "./finanzasDrawer.module.scss";

// Catálogo 03 (unidades de medida) que acepta el backend.
const UNIDADES = [
  ["NIU", "Unidad"], ["ZZ", "Servicio"], ["MTK", "m²"], ["MTR", "Metro"], ["KGM", "Kg"],
];

const itemVacio = () => ({ cantidad: "1", unidad: "NIU", descripcion: "", valorUnitario: "" });
const esRuc = (doc) => /^(10|15|16|17|20)\d{9}$/.test(String(doc || "").trim());

function enDias(dias = 30) {
  const d = new Date();
  d.setDate(d.getDate() + dias);
  return d.toLocaleDateString("en-CA");
}

// Factura o boleta. Sin cotizacionId los ítems son libres; con cotizacionId el
// formulario se prellena con el cliente y los ítems de la cotización (editables)
// y al emitir la cotización pasa a FACTURADA. Totales, detracción y neto son una
// vista previa: el backend vuelve a calcularlos.
export default function NuevaFacturaDrawer({ open, onClose, onEmitido, showToast, cotizacionId = null, tipoInicial = "FACTURA" }) {
  const [opciones, setOpciones] = useState(null);
  const [cotizacion, setCotizacion] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [tipo, setTipo] = useState("FACTURA");
  const [cliente, setCliente] = useState({ numDoc: "", nombre: "", direccion: "" });
  const [advertencia, setAdvertencia] = useState(null);
  const [buscando, setBuscando] = useState(false);
  const [items, setItems] = useState([itemVacio()]);
  const [formaPago, setFormaPago] = useState("CONTADO");
  const [cuotas, setCuotas] = useState([]);
  // Mientras nadie escriba un monto, las cuotas siguen al neto en partes iguales.
  const [cuotasManuales, setCuotasManuales] = useState(false);
  // Días de crédito pactados (cotización o cliente): fijan el vencimiento sugerido.
  const [diasCredito, setDiasCredito] = useState(null);
  // null = automática (factura > monto mínimo); true/false = elegida por el usuario
  const [aplicarDetraccion, setAplicarDetraccion] = useState(null);
  const [codigoDetraccion, setCodigoDetraccion] = useState(null);
  const [observacion, setObservacion] = useState("");
  const [moneda, setMoneda] = useState("PEN");
  const [tipoCambio, setTipoCambio] = useState(null); // { fecha, venta } (solo USD)
  const [agenteRetencion, setAgenteRetencion] = useState(null); // true/false/null (no consultado)
  // Cuentas para el pago impresas en el comprobante. null = sugeridas (las de la
  // cotización o las de la moneda, más la de detracciones si aplica).
  const [cuentasEmpresa, setCuentasEmpresa] = useState(null);
  const [cuentaIdsElegidas, setCuentaIdsElegidas] = useState(null);
  const [cuentaIdsCotizacion, setCuentaIdsCotizacion] = useState(null);
  const [emitiendo, setEmitiendo] = useState(false);
  const [error, setError] = useState(null);

  // Al abrir: catálogos y, si viene de una cotización, el borrador prellenado.
  useEffect(() => {
    if (!open) return;
    setTipo(tipoInicial);
    setCliente({ numDoc: "", nombre: "", direccion: "" });
    setAdvertencia(null);
    setItems([itemVacio()]);
    setFormaPago("CONTADO");
    setCuotas([]);
    setCuotasManuales(false);
    setDiasCredito(null);
    setAplicarDetraccion(null);
    setMoneda("PEN");
    setTipoCambio(null);
    setAgenteRetencion(null);
    setCodigoDetraccion(null);
    setObservacion("");
    setError(null);
    setCotizacion(null);
    setCuentaIdsElegidas(null);
    setCuentaIdsCotizacion(null);

    let vigente = true;
    setCargando(true);
    Promise.all([
      getOpcionesComprobante(),
      cotizacionId ? getBorradorCotizacion(cotizacionId) : null,
      getCuentasParaDocumentos().catch(() => null),
    ])
      .then(([ops, borrador, cuentas]) => {
        if (!vigente) return;
        setOpciones(ops);
        setCuentasEmpresa(cuentas);
        if (borrador?.cuentaBancariaIds?.length) setCuentaIdsCotizacion(borrador.cuentaBancariaIds);
        if (borrador) {
          setCotizacion({ ...borrador.cotizacion, puedeFactura: borrador.puedeFactura, numDoc: borrador.cliente.numDoc || "", nombreCliente: borrador.cliente.nombre });
          setAgenteRetencion(borrador.agenteRetencion);
          setTipo(borrador.puedeFactura ? tipoInicial : "BOLETA");
          setCliente({ numDoc: borrador.cliente.numDoc || "", nombre: borrador.cliente.nombre || "", direccion: borrador.cliente.direccion || "" });
          setItems(borrador.items.map((it) => ({ ...it, cantidad: String(it.cantidad), valorUnitario: String(it.valorUnitario) })));
          aplicarCondicion(borrador.condicion, borrador.puedeFactura);
        }
      })
      .catch((err) => vigente && setError(err.response?.data?.message || "No se pudo preparar el comprobante"))
      .finally(() => vigente && setCargando(false));
    return () => { vigente = false; };
  }, [open, cotizacionId, tipoInicial]);

  const codigos = opciones?.detraccion.codigos || [];
  const codigoElegido = codigoDetraccion || opciones?.detraccion.codigoPorDefecto;
  const datosCodigo = codigos.find((d) => d.codigo === codigoElegido);

  // En dólares: topes de S/ 700 y detracción en soles (tipo de cambio venta SUNAT);
  // total, neto y cuotas en dólares.
  const totales = useMemo(() => {
    const { valorVenta, igv, total } = totalesDe(items.map((it) => r2((Number(it.cantidad) || 0) * (Number(it.valorUnitario) || 0))));
    const totalSoles = moneda === "USD" ? r2(total * (tipoCambio?.venta || 0)) : total;
    const superaMinimo = tipo === "FACTURA" && totalSoles > (opciones?.detraccion.montoMinimo ?? 700);
    const aplica = superaMinimo && (aplicarDetraccion ?? true);
    const pct = aplica && datosCodigo ? datosCodigo.porcentaje : 0;
    // La detracción en soles se redondea al sol hacia arriba (igual que el backend).
    const detraccionSoles = pct ? Math.ceil(r2(totalSoles * pct / 100) - 0.000001) : 0;
    const detraccion = moneda === "USD" ? r2(total * pct / 100) : detraccionSoles;
    const retencion = tipo === "FACTURA" && agenteRetencion && !aplica && totalSoles > 700
      ? r2(total * (opciones?.retencionPorcentaje ?? 3) / 100) : 0;
    return { valorVenta, igv, total, totalSoles, superaMinimo, aplica, detraccion, detraccionSoles, retencion, neto: r2(total - detraccion) };
  }, [items, tipo, opciones, aplicarDetraccion, datosCodigo, moneda, tipoCambio, agenteRetencion]);
  const M = (v) => monto(v, moneda);
  const cuentaIds = cuentaIdsElegidas
    ?? (cuentasEmpresa && cuentaIdsCotizacion ? ajustarCuentaDetraccion(cuentaIdsCotizacion, cuentasEmpresa, totales.aplica) : null)
    ?? (cuentasEmpresa ? cuentasSugeridas(cuentasEmpresa, { moneda, conDetraccion: totales.aplica }) : []);

  // Las cotizaciones están en soles: al cambiar de moneda sus precios se convierten
  // con el tipo de cambio del día (los ítems libres se dejan como se escribieron).
  const cambiarMoneda = async (m) => {
    if (m === moneda) return;
    let tc = tipoCambio;
    if (m === "USD" && !tc) {
      try {
        tc = await getTipoCambio();
        setTipoCambio(tc);
      } catch (err) {
        setError(err.response?.data?.message || "No se pudo obtener el tipo de cambio");
        return;
      }
    }
    setMoneda(m);
    setCuotas([]);
    setCuotasManuales(false);
    setFormaPago("CONTADO");
    setCuentaIdsElegidas(null);
    setCuentaIdsCotizacion(null);
    if (cotizacion && tc?.venta) {
      const convertir = (v) => String(m === "USD" ? Number((v / tc.venta).toFixed(4)) : r2(v * tc.venta));
      setItems((prev) => prev.map((it) => ({ ...it, valorUnitario: convertir(Number(it.valorUnitario) || 0) })));
    }
  };

  // Condición pactada → forma de pago precargada (el crédito solo aplica a facturas).
  function aplicarCondicion(condicion, puedeFactura = true) {
    if (condicion?.condicionPago !== "CREDITO" || !puedeFactura) return;
    setDiasCredito(condicion.diasCredito || 30);
    setFormaPago("CREDITO");
    setCuotas([]);
    setCuotasManuales(false);
  }

  // Cuotas automáticas: una por el neto (o las que haya, en partes iguales) y se
  // recalculan si cambian los ítems o la detracción. La última absorbe los céntimos.
  useEffect(() => {
    if (formaPago !== "CREDITO" || cuotasManuales || !(totales.neto > 0)) return;
    setCuotas((prev) => {
      const lista = prev.length ? prev : [{ fechaVencimiento: enDias(diasCredito || 30) }];
      const parte = r2(totales.neto / lista.length);
      return lista.map((q, i) => ({
        ...q, monto: String(i === lista.length - 1 ? r2(totales.neto - parte * (lista.length - 1)) : parte),
      }));
    });
  }, [formaPago, cuotasManuales, cuotas.length, totales.neto, diasCredito]);

  // El aviso de un intento anterior se quita al corregir el formulario.
  useEffect(() => { setError(null); }, [items, cuotas, tipo, formaPago, aplicarDetraccion, codigoDetraccion, cliente]);

  const sumaCuotas = r2(cuotas.reduce((a, q) => a + (Number(q.monto) || 0), 0));
  const facturaSinRuc = tipo === "FACTURA" && cliente.numDoc && !esRuc(cliente.numDoc);

  const buscar = async () => {
    const doc = cliente.numDoc.trim();
    if (!/^\d{8}$|^\d{11}$/.test(doc)) return setError("Ingresa un RUC de 11 dígitos o un DNI de 8");
    setBuscando(true);
    setError(null);
    try {
      const r = await consultarDocumento(doc);
      setCliente({ numDoc: r.numDoc, nombre: r.nombre || "", direccion: r.direccion || "" });
      setAdvertencia(r.advertencia);
      setAgenteRetencion(r.agenteRetencion ?? null);
      if (tipo === "FACTURA") aplicarCondicion(r.condicion);
    } catch (err) {
      setAdvertencia(null);
      setError(err.response?.data?.message || "No se pudo consultar el documento");
    } finally {
      setBuscando(false);
    }
  };

  const cambiarItem = (i, campo, valor) =>
    setItems((prev) => prev.map((it, j) => (j === i ? { ...it, [campo]: valor } : it)));

  // Diferencias con la cotización que conviene confirmar antes de emitir.
  const totalConIgv = cotizacion && !cotizacion.conIgv ? totalesDe([cotizacion.total]).total : null;
  const soloFaltaIgv = totalConIgv !== null && Math.abs(totales.totalSoles - totalConIgv) <= (moneda === "USD" ? 1 : 0.009);
  const otroDocumento = cotizacion?.numDoc && cliente.numDoc && cliente.numDoc !== cotizacion.numDoc;

  const emitir = async () => {
    setError(null);
    const etiqueta = tipo === "FACTURA" ? "la factura" : "la boleta";
    if (!confirm(`¿Emitir ${etiqueta} por ${M(totales.total)} a ${cliente.nombre || "este cliente"}? Se enviará a SUNAT.`)) return;
    setEmitiendo(true);
    try {
      const c = await emitirComprobanteManual({
        tipo,
        cotizacionId: cotizacion?.id,
        cliente,
        items: items.map((it) => ({ ...it, cantidad: Number(it.cantidad), valorUnitario: Number(it.valorUnitario) })),
        moneda,
        formaPago: tipo === "FACTURA" ? formaPago : "CONTADO",
        cuotas: tipo === "FACTURA" && formaPago === "CREDITO"
          ? cuotas.map((q) => ({ monto: Number(q.monto), fechaVencimiento: q.fechaVencimiento }))
          : undefined,
        detraccion: tipo === "FACTURA" ? { aplicar: totales.aplica, codigo: codigoElegido } : undefined,
        observacion,
        cuentaBancariaIds: cuentasEmpresa ? cuentaIds : undefined,
      });
      if (c.estado === "ACEPTADO") showToast(`${c.numero} aceptada por SUNAT`, "success");
      else showToast(`${c.numero}: ${c.estado}. ${c.sunatMensaje || ""}`);
      onEmitido(c);
      onClose();
    } catch (err) {
      console.error("❌ Error emitiendo comprobante:", err);
      setError(err.response?.data?.message || "No se pudo emitir el comprobante");
    } finally {
      setEmitiendo(false);
    }
  };

  const fila = (label, valor, fuerte) => (
    <div className={`${fd.filaEntre} ${fuerte ? fd.totalFuerte : ""}`}>
      <span>{label}</span><span>{valor}</span>
    </div>
  );

  return (
    <Drawer
      open={open}
      onClose={onClose}
      wide
      eyebrow={cotizacion ? `Desde cotización ${cotizacion.numero}` : "Comprobante electrónico"}
      title={tipo === "FACTURA" ? "Nueva factura" : "Nueva boleta"}
      footer={
        <>
          {error && <div role="alert" className={`${fd.aviso} ${fd.avisoError} ${fd.avisoPie}`}>{error}</div>}
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button onClick={emitir} loading={emitiendo} disabled={cargando || facturaSinRuc}>Emitir a SUNAT</Button>
        </>
      }
    >
      {cargando ? <p>Cargando…</p> : (
      <div className={fd.pilaUna}>
        <Field as="select" label="Tipo" value={tipo} onChange={(e) => setTipo(e.target.value)}>
          <option value="FACTURA" disabled={cotizacion && !cotizacion.puedeFactura}>
            Factura{cotizacion && !cotizacion.puedeFactura ? " (el cliente no tiene RUC)" : ""}
          </option>
          <option value="BOLETA">Boleta</option>
        </Field>
        <Field as="select" label="Moneda" ayuda="moneda" value={moneda} onChange={(e) => cambiarMoneda(e.target.value)}
          hint={moneda === "USD" && tipoCambio ? `Tipo de cambio venta SUNAT del ${tipoCambio.fecha}: ${tipoCambio.venta}` : undefined}>
          <option value="PEN">Soles (S/)</option>
          <option value="USD">Dólares (US$)</option>
        </Field>

        <div className={fd.filaFin}>
          <div className={fd.crece}>
            <Field
              label={tipo === "FACTURA" ? "RUC del cliente" : "DNI o RUC del cliente"}
              value={cliente.numDoc}
              inputMode="numeric"
              maxLength={11}
              onChange={(e) => setCliente((c) => ({ ...c, numDoc: e.target.value.replace(/\D/g, "") }))}
              onKeyDown={(e) => e.key === "Enter" && buscar()}
              error={facturaSinRuc ? "La factura requiere RUC (11 dígitos). Para DNI usa boleta." : undefined}
            />
          </div>
          <Button variant="secondary" icon={Search} loading={buscando} onClick={buscar}>Buscar en SUNAT</Button>
        </div>
        {advertencia && <div className={`${fd.aviso} ${fd.avisoError}`}>⚠ {advertencia}</div>}
        {otroDocumento && (
          <div className={`${fd.aviso} ${fd.avisoAlerta}`}>
            Este documento no es el del cliente de la cotización ({cotizacion.nombreCliente}, {cotizacion.numDoc}). Confírmalo antes de emitir.
          </div>
        )}
        <Field label="Razón social / Nombre" value={cliente.nombre} onChange={(e) => setCliente((c) => ({ ...c, nombre: e.target.value }))} />
        <Field label="Dirección" value={cliente.direccion} onChange={(e) => setCliente((c) => ({ ...c, direccion: e.target.value }))} />

        <div>
          <strong>Ítems</strong>
          <span className={fd.enlineaTenue}> — valor unitario sin IGV</span>
          <table className={fd.tablaItems}>
            <thead>
              <tr>
                <th className={fd.col70}>Cant.</th>
                <th className={fd.col95}>Unidad</th>
                <th>Descripción</th>
                <th className={fd.col90}>V. unit.</th>
                <th className={`${fd.col90} ${fd.num}`}>Importe</th>
                <th className={fd.col32} />
              </tr>
            </thead>
            <tbody>
              {items.map((it, i) => (
                <tr key={i}>
                  <td>
                    <input className={fd.inputCelda} type="number" min="0" step="any" value={it.cantidad}
                      onChange={(e) => cambiarItem(i, "cantidad", e.target.value)} />
                  </td>
                  <td>
                    <select className={fd.inputCelda} value={it.unidad} onChange={(e) => cambiarItem(i, "unidad", e.target.value)}>
                      {UNIDADES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </select>
                  </td>
                  <td>
                    <textarea className={`${fd.inputCelda} ${fd.areaCelda}`} rows={2} value={it.descripcion}
                      onChange={(e) => cambiarItem(i, "descripcion", e.target.value)} />
                  </td>
                  <td>
                    <input className={fd.inputCelda} type="number" min="0" step="any" value={it.valorUnitario}
                      onChange={(e) => cambiarItem(i, "valorUnitario", e.target.value)} />
                  </td>
                  <td className={`${fd.num} ${fd.importe}`}>
                    {M(r2((Number(it.cantidad) || 0) * (Number(it.valorUnitario) || 0)))}
                  </td>
                  <td>
                    <Button size="sm" variant="ghost" icon={Trash2} aria-label="Quitar ítem"
                      disabled={items.length === 1} onClick={() => setItems((p) => p.filter((_, j) => j !== i))} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Button size="sm" variant="ghost" icon={Plus} onClick={() => setItems((p) => [...p, itemVacio()])}>Agregar ítem</Button>
        </div>

        <div className={fd.cajaResumen}>
          {fila("Valor venta", M(totales.valorVenta))}
          {fila(`IGV (${IGV_RATE * 100}%)`, M(totales.igv))}
          {fila("Importe total", M(totales.total), true)}
          {moneda === "USD" && fila(`Equivale a (TC ${tipoCambio?.venta ?? "…"})`, soles(totales.totalSoles))}
          {totales.aplica && (
            <>
              {fila(`Detracción ${datosCodigo?.porcentaje}% (${codigoElegido})`,
                `− ${M(totales.detraccion)}${moneda === "USD" ? ` (${soles(totales.detraccionSoles)})` : ""}`)}
              {fila("Neto a cobrar al cliente", M(totales.neto), true)}
            </>
          )}
        </div>
        {cotizacion && Math.abs(totales.totalSoles - cotizacion.total) > (moneda === "USD" ? 1 : 0.009) && (
          <div className={`${fd.aviso} ${fd.avisoAlerta}`}>
            {soloFaltaIgv
              ? `La cotización se aprobó sin IGV por ${soles(cotizacion.total)}. El comprobante suma el ${IGV_RATE * 100} % de IGV (${soles(r2(totalConIgv - cotizacion.total))}): el cliente pagará ${soles(totales.totalSoles)}. Confirma que lo sepa.`
              : `El total (${soles(totales.totalSoles)}) es distinto al de la cotización (${soles(cotizacion.total)}).`}
          </div>
        )}
        {totales.retencion > 0 && (
          <div className={fd.aviso}>
            El cliente es <strong>agente de retención</strong>: al pagar retendrá el {opciones?.retencionPorcentaje ?? 3}% ({M(totales.retencion)}).
            Regístralo en Cobros como "Retención" con el n.° de su comprobante de retención.
          </div>
        )}

        {tipo === "FACTURA" && totales.superaMinimo && (
          <div className={fd.pilaChica}>
            <label className={fd.filaCheck}>
              <input type="checkbox" checked={totales.aplica} onChange={(e) => setAplicarDetraccion(e.target.checked)} />
              Aplicar detracción (factura mayor a {soles(opciones?.detraccion.montoMinimo)})
            </label>
            {totales.aplica && (
              <Field as="select" label="Bien o servicio sujeto a detracción" ayuda="detraccionFactura" value={codigoElegido}
                onChange={(e) => setCodigoDetraccion(e.target.value)}>
                {codigos.map((d) => (
                  <option key={d.codigo} value={d.codigo}>{d.codigo} — {d.descripcion} ({d.porcentaje}%)</option>
                ))}
              </Field>
            )}
          </div>
        )}

        {tipo === "FACTURA" && (
          <div className={fd.pilaChica}>
            <Field as="select" label="Forma de pago" ayuda="formaPago" value={formaPago} onChange={(e) => setFormaPago(e.target.value)}
              hint={diasCredito ? `Condición pactada: crédito a ${diasCredito} días` : undefined}>
              <option value="CONTADO">Contado</option>
              <option value="CREDITO">Crédito</option>
            </Field>
            {formaPago === "CREDITO" && (
              <>
                {cuotas.map((q, i) => (
                  <div key={i} className={fd.fila}>
                    <span className={fd.cuotaEtiqueta}>Cuota {i + 1}</span>
                    <input className={fd.inputCelda} type="number" step="any" value={q.monto}
                      onChange={(e) => { setCuotasManuales(true); setCuotas((p) => p.map((x, j) => (j === i ? { ...x, monto: e.target.value } : x))); }} />
                    <input className={fd.inputCelda} type="date" value={q.fechaVencimiento}
                      onChange={(e) => setCuotas((p) => p.map((x, j) => (j === i ? { ...x, fechaVencimiento: e.target.value } : x)))} />
                    <Button size="sm" variant="ghost" icon={Trash2} aria-label="Quitar cuota" disabled={cuotas.length === 1}
                      onClick={() => setCuotas((p) => p.filter((_, j) => j !== i))} />
                  </div>
                ))}
                <div className={fd.filaWrap}>
                  <Button size="sm" variant="ghost" icon={Plus}
                    onClick={() => setCuotas((p) => [...p, { monto: "0", fechaVencimiento: enDias(diasCredito || 30) }])}>Agregar cuota</Button>
                  <Button size="sm" variant="ghost" onClick={() => setCuotasManuales(false)}>Repartir neto en partes iguales</Button>
                  <span className={`${fd.cuotaSuma} ${Math.abs(sumaCuotas - totales.neto) > 0.009 ? fd.cuotaDescuadre : ""}`}>
                    Cuotas: {M(sumaCuotas)} de {M(totales.neto)}
                  </span>
                </div>
              </>
            )}
          </div>
        )}

        <CuentasBancariasPicker cuentas={cuentasEmpresa} value={cuentaIds} onChange={setCuentaIdsElegidas} />

        <Field as="textarea" label="Observación (uso interno)" rows={2} value={observacion} onChange={(e) => setObservacion(e.target.value)} />
      </div>
      )}
    </Drawer>
  );
}
