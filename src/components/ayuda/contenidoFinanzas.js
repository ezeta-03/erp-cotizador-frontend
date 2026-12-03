// Contenido de la ayuda contextual de Finanzas (signos «?»).
// Cada bloque es un texto o uno de: { proceso }, { pasos }, { lista }, { estados: [[tono, nombre, texto]] },
// { formula }, { aviso }, { ir: "segmento", etiqueta }.
// Si cambia una regla en el backend, actualizarla también aquí.

export const PROCESO = [
  ["cotizacion", "Cotización"],
  ["factura", "Factura"],
  ["sunat", "SUNAT"],
  ["cobro", "Cobro"],
  ["caja", "Caja y Bancos"],
  ["reportes", "Reportes"],
];

const ESTADOS_SALDO = [
  ["yellow", "PENDIENTE", "Aún no hay pagos."],
  ["blue", "PARCIAL", "Hay pagos, pero falta saldo o la detracción."],
  ["red", "VENCIDO", "Pasó la fecha de pago. Al contado, vence el día de la emisión."],
  ["green", "PAGADO", "Saldo y detracción en cero."],
  ["gray", "ANULADO", "Ya no se cobra ni se paga."],
];

// Ayuda de cada pantalla: menú de temas.
export const PANTALLAS = {
  finanzas: {
    titulo: "Cómo funciona Finanzas",
    resumen: "Todo empieza en una venta o una compra y termina en los reportes.",
    temas: [
      { id: "venta", titulo: "El camino de una venta", bloques: [
        { proceso: "cotizacion" },
        { pasos: [
          "El cliente aprueba la cotización.",
          "En Facturación emites la factura o boleta y SUNAT responde.",
          "Si la acepta, aparece en Cuentas por cobrar.",
          "Registras el cobro y eliges la cuenta donde entró el dinero.",
          "El movimiento pasa solo a Caja y Bancos, Flujo de Efectivo y Libro Mayor.",
        ] },
        { ir: "facturar", etiqueta: "Ir a Facturación" },
      ] },
      { id: "compra", titulo: "El camino de una compra", bloques: [
        { pasos: [
          "Registras el documento del proveedor en Cuentas por pagar.",
          "Le pones categoría de gasto y adjuntas el comprobante.",
          "Registras el pago y la cuenta de la que sale.",
          "El gasto aparece en el Libro Mayor por su fecha de emisión; el dinero, en el Flujo por su fecha de pago.",
        ] },
        { ir: "cuentas-por-pagar", etiqueta: "Ir a Cuentas por pagar" },
      ] },
      { id: "donde", titulo: "¿Qué pantalla uso para…?", bloques: [
        { lista: [
          "Emitir o anular una factura: Facturación.",
          "Saber quién me debe: Cuentas por cobrar.",
          "Saber a quién le debo: Cuentas por pagar.",
          "Ver cuánto dinero hay: Caja y Bancos.",
          "Saber si gané o perdí: Libro Mayor.",
          "Ver cuánto entró y salió por mes: Flujo de Efectivo.",
          "Comparar ventas, clientes y proveedores: Reportes.",
        ] },
      ] },
      { id: "palabras", titulo: "Palabras clave", bloques: [
        { lista: [
          "Detracción: parte de la factura que se deposita en la cuenta del Banco de la Nación (BN).",
          "Retención: 3 % que descuenta un cliente agente de retención y paga a SUNAT.",
          "Nota de crédito: baja o anula un comprobante. Nota de débito: lo aumenta.",
          "CDR: constancia con la que SUNAT confirma que recibió el comprobante.",
          "Devengado: se cuenta por la fecha del documento, aunque no se haya pagado.",
        ] },
      ] },
    ],
  },

  facturar: {
    titulo: "Facturación",
    resumen: "Emite comprobantes y los envía a SUNAT a través del PSE.",
    temas: [
      { id: "que", titulo: "¿Qué hace esta pantalla?", bloques: [
        { proceso: "factura" },
        "Cotizaciones: las aprobadas listas para facturar.",
        "Comprobantes SUNAT: todo lo emitido, con su respuesta y sus cobros.",
        "El ERP arma el XML, el PSE lo firma y lo envía, y SUNAT devuelve una constancia (CDR).",
      ] },
      { id: "emitir", titulo: "Emitir desde una cotización", bloques: [
        { pasos: [
          "En Cotizaciones, pulsa Factura (cliente con RUC) o Boleta.",
          "Revisa cliente, ítems, moneda y total.",
          "Elige contado o crédito. A crédito, las cuotas deben sumar el neto.",
          "Confirma la detracción si la factura supera S/ 700.",
          "Emite. Si SUNAT acepta, la cotización pasa a Facturada.",
        ] },
        { aviso: "La cotización está en soles. Si eliges dólares, los precios se convierten con el tipo de cambio SUNAT del día." },
      ] },
      { id: "estados", titulo: "Respuestas de SUNAT", bloques: [
        { estados: [
          ["green", "ACEPTADO", "Válido. Ya puedes cobrarlo y enviarlo por correo."],
          ["red", "RECHAZADO", "No es válido y su número no se reutiliza. Corrige el dato y emite otro."],
          ["orange", "ERROR", "No hubo respuesta clara. Pulsa Reenviar; no emitas otro."],
          ["yellow", "PENDIENTE", "Se está enviando o se interrumpió. Espera y pulsa Reenviar."],
        ] },
        { aviso: "Reenvía pronto: SUNAT limita los días para recibir un comprobante después de su fecha de emisión." },
      ] },
      { id: "anular", titulo: "Anular o corregir", bloques: [
        "Un comprobante aceptado no se borra: se corrige con una nota.",
        { lista: [
          "Anulación, error en el RUC o devolución total: nota de crédito que anula todo.",
          "Descuento o devolución parcial: nota de crédito por esa parte.",
          "Intereses, penalidad o aumento: nota de débito.",
        ] },
        { aviso: "Si ya habías cobrado, la nota no devuelve el dinero: revisa los cobros registrados." },
      ] },
      { id: "botones", titulo: "Qué hace cada botón", bloques: [
        { lista: [
          "PDF, XML y CDR: descargan el impreso, el archivo firmado y la constancia de SUNAT.",
          "Correo: envía los tres al cliente.",
          "Verificar: pregunta a SUNAT si el comprobante existe y es válido.",
          "Cobros: registra lo que paga el cliente.",
          "Registrar comprobante SOL: anota uno hecho en el portal SUNAT, solo para cobrarlo.",
        ] },
      ] },
    ],
  },

  "cuentas-por-cobrar": {
    titulo: "Cuentas por cobrar",
    resumen: "Lo que los clientes te deben y cuándo vence.",
    temas: [
      { id: "que", titulo: "¿Qué hace esta pantalla?", bloques: [
        { proceso: "cobro" },
        "Reúne las facturas y boletas aceptadas con saldo, por cliente o por comprobante. Historial incluye las pagadas y anuladas.",
      ] },
      { id: "cobrar", titulo: "Registrar un cobro", bloques: [
        { pasos: [
          "Pulsa Cobrar en el comprobante.",
          "Adjunta la constancia: el sistema lee operación, fecha y monto. Revísalos.",
          "Elige la cuenta donde entró el dinero.",
          "Registra el pago. El saldo baja y Caja y Bancos sube.",
        ] },
      ] },
      { id: "detraccion", titulo: "Factura con detracción", bloques: [
        "Caso normal: el cliente paga el neto y deposita la detracción en tu cuenta del BN.",
        { pasos: [
          "Registra el neto como Cobro.",
          "Registra el depósito como Detracción, en la cuenta del BN.",
          "La factura queda PAGADA. No debes reenviar ese dinero.",
        ] },
        "Si el cliente te paga el 100 %: registra el total como Cobro. La detracción pasa a Detracciones por depositar y te toca depositarla.",
        { ir: "cuentas-por-pagar", etiqueta: "Ver Detracciones por depositar" },
      ] },
      { id: "estados", titulo: "Estados", bloques: [{ estados: ESTADOS_SALDO }] },
      { id: "sol", titulo: "Comprobantes del portal SOL", bloques: [
        "Si emitiste en el portal de SUNAT, regístralo aquí o impórtalo con Excel para cobrarlo. No se vuelve a enviar a SUNAT.",
        { aviso: "Lo que indiques como «ya cobrado» no entra a ninguna cuenta de Caja y Bancos." },
      ] },
      { id: "error", titulo: "Me equivoqué en un cobro", bloques: [
        "Abre Cobros y elimínalo: el saldo y Caja y Bancos se recalculan. Una detracción ya depositada no se borra.",
      ] },
    ],
  },

  "cuentas-por-pagar": {
    titulo: "Cuentas por pagar",
    resumen: "Lo que debes a proveedores, arrendadores de paneles y al BN.",
    temas: [
      { id: "que", titulo: "¿Qué hace esta pantalla?", bloques: [
        { lista: [
          "Pendientes: deudas abiertas y cuotas de paneles de los próximos 30 días.",
          "Documentos: todo lo registrado, pagado o anulado.",
          "Proveedores, Categorías y Líneas de negocio: catálogos que ordenan el gasto.",
        ] },
      ] },
      { id: "registrar", titulo: "Registrar un documento", bloques: [
        { pasos: [
          "Elige el proveedor y el tipo de documento.",
          "Escribe serie, número, fecha y total.",
          "Revisa el IGV, la detracción y la retención si las hay.",
          "Elige la categoría de gasto y, si corresponde, proyecto u orden de compra.",
          "Adjunta la factura: así queda conciliada en el Libro Mayor.",
        ] },
        { aviso: "Nota de venta: gasto sin comprobante válido. No lleva IGV y no es deducible." },
      ] },
      { id: "pagar", titulo: "Pagar", bloques: [
        { pasos: [
          "Pulsa Pagos (o Pagar en una cuota de panel).",
          "Elige pago al proveedor o depósito de su detracción.",
          "Indica la cuenta de la que sale el dinero.",
        ] },
        "Una cuota pagada aquí también queda cancelada en Outdoor → Proveedores.",
      ] },
      { id: "almacen", titulo: "Estados de almacén", bloques: [
        { estados: [
          ["orange", "Ingreso pendiente", "Comprado, pero sin entrada de almacén vinculada."],
          ["yellow", "Salida pendiente", "Entró para un proyecto y aún no sale todo."],
          ["blue", "En almacén", "Entró y quedó en stock."],
          ["green", "Despachado", "Ya salió al proyecto."],
        ] },
      ] },
      { id: "estados", titulo: "Estados de pago", bloques: [{ estados: ESTADOS_SALDO }] },
    ],
  },

  "caja-bancos": {
    titulo: "Caja y Bancos",
    resumen: "Tus cuentas, su saldo y cada movimiento.",
    temas: [
      { id: "que", titulo: "¿Qué hace esta pantalla?", bloques: [
        { proceso: "caja" },
        "Aquí no se escriben movimientos: llegan solos al registrar cobros, pagos, planillas y depósitos de detracción.",
      ] },
      { id: "saldo", titulo: "Cómo se calcula el saldo", bloques: [
        { formula: "Saldo inicial + ingresos − egresos" },
        "Solo cuentan los movimientos desde la fecha del saldo inicial. Pon el saldo exacto de tu banco al empezar ese día.",
      ] },
      { id: "cuenta", titulo: "Crear una cuenta", bloques: [
        { pasos: [
          "Pulsa Nueva cuenta.",
          "Elige el tipo. Para el BN usa Detracciones.",
          "Indica moneda, saldo inicial y su fecha.",
        ] },
        { aviso: "Con movimientos registrados ya no se puede cambiar la moneda." },
      ] },
      { id: "cuadra", titulo: "Mi saldo no cuadra con el banco", bloques: [
        { lista: [
          "Revisa la fecha y el monto del saldo inicial.",
          "Busca cobros o pagos sin registrar, o en otra cuenta.",
          "Las comisiones e ITF del banco deben registrarse como gasto en Cuentas por pagar.",
          "Los traslados entre tus cuentas, salvo los de detracción, aún no se pueden registrar.",
        ] },
      ] },
    ],
  },

  "libro-mayor": {
    titulo: "Libro Mayor",
    resumen: "Cuánto vendiste, gastaste y ganaste, por la fecha de cada documento.",
    temas: [
      { id: "que", titulo: "¿Qué hace esta pantalla?", bloques: [
        { proceso: "reportes" },
        "Resume el periodo por cuenta de banco, ventas y categoría de gasto. Es un mayor simple, sin partida doble.",
        { formula: "Resultado = ventas − costo de venta − gasto operativo" },
      ] },
      { id: "fecha", titulo: "¿Por qué no coincide con el Flujo?", bloques: [
        "El Mayor usa la fecha del documento y montos sin IGV (las boletas de proveedor, con IGV: no dan crédito fiscal). El Flujo usa la fecha en que se movió el dinero y montos con IGV.",
        { ir: "flujo-efectivo", etiqueta: "Ir a Flujo de Efectivo" },
      ] },
      { id: "columnas", titulo: "Cómo leer las columnas", bloques: [
        { lista: [
          "Bancos y gastos: Debe aumenta, Haber disminuye.",
          "Ventas: Haber aumenta, Debe (notas de crédito) disminuye.",
          "Saldo anterior: en bancos, lo que había; en ventas y gastos, lo acumulado del año.",
        ] },
      ] },
      { id: "conciliar", titulo: "Qué es «conciliado»", bloques: [
        "Un gasto está conciliado si su documento tiene al menos un archivo adjunto. No significa que esté pagado.",
        { ir: "cuentas-por-pagar", etiqueta: "Adjuntar en Cuentas por pagar" },
      ] },
    ],
  },

  "flujo-efectivo": {
    titulo: "Flujo de Efectivo",
    resumen: "El dinero que entró y salió de verdad, mes a mes.",
    temas: [
      { id: "que", titulo: "¿Qué hace esta pantalla?", bloques: [
        { proceso: "reportes" },
        { lista: [
          "Entradas: cobros y detracciones que depositan los clientes.",
          "Salidas: pagos a proveedores, cuotas de paneles y planillas pagadas.",
          "No cuenta: retenciones ni traslados entre tus propias cuentas.",
        ] },
      ] },
      { id: "leer", titulo: "Cómo leerlo", bloques: [
        { formula: "Saldo final = saldo inicial + entradas − salidas" },
        "Pulsa una fila para ver el detalle por cliente o proveedor. Soles y dólares van por separado; Excel y PDF, consolidados en soles.",
      ] },
      { id: "blanco", titulo: "¿Por qué hay saldos en blanco?", bloques: [
        "Alguna cuenta de esa moneda todavía no tenía saldo inicial al 1 de ese mes.",
        { ir: "caja-bancos", etiqueta: "Revisar cuentas" },
      ] },
      { id: "lineas", titulo: "Salidas por línea de negocio", bloques: [
        "Cada pago se reparte según los porcentajes del proveedor. Cambiarlos también cambia los periodos anteriores.",
      ] },
    ],
  },

  reportes: {
    titulo: "Reportes",
    resumen: "Comparaciones listas para exportar a Excel. Solo Zaazmago.",
    temas: [
      { id: "cuales", titulo: "Qué muestra cada reporte", bloques: [
        { lista: [
          "Recaudado vs por cobrar: lo facturado, lo que entró y lo que falta.",
          "Ventas por documento: facturas, boletas y notas por mes.",
          "Precios de proveedores: cómo cambió el precio de cada ítem.",
          "Qué compraron los clientes y productos más vendidos: venta sin IGV, sin anulados.",
          "Mejores vendedores: por quien hizo la cotización.",
          "Mejores compradores: por quien creó la orden de compra.",
        ] },
      ] },
      { id: "fechas", titulo: "Qué fecha usa cada dato", bloques: [
        { lista: [
          "Facturado y por cobrar: fecha de emisión. El saldo es el de hoy.",
          "Recaudado: fecha del cobro. Puede incluir facturas de meses anteriores.",
        ] },
      ] },
    ],
  },

  planilla: {
    titulo: "Planilla",
    resumen: "Calcula, cierra y paga los sueldos del mes.",
    temas: [
      { id: "pasos", titulo: "Paso a paso", bloques: [
        { pasos: [
          "Calcula la planilla del mes.",
          "Revisa faltas, tardanzas y otros descuentos; recalcula si cambió la asistencia.",
          "Ciérrala: pasa al Libro Mayor como gasto y ya no se modifica.",
          "Registra el pago: sale de la cuenta y aparece en Caja y Bancos y en el Flujo.",
        ] },
      ] },
      { id: "calculo", titulo: "Cómo se calcula", bloques: [
        { formula: "Neto = sueldo + asignación + comisión − faltas − tardanzas − otros descuentos" },
        { lista: [
          "Falta: sueldo ÷ 30 por cada día laborable sin marcación.",
          "Comisión: % del vendedor sobre lo cobrado en el mes de sus cotizaciones.",
        ] },
        { aviso: "No calcula ONP, AFP ni EsSalud, y los feriados cuentan como día laborable: corrígelos antes de cerrar." },
      ] },
    ],
  },
};

// Explicaciones puntuales, junto a un campo, KPI o columna.
export const CONCEPTOS = {
  saldoCaja: { titulo: "Saldo en caja y bancos", bloques: ["Suma del saldo de tus cuentas activas. Incluye la cuenta de detracciones, que solo sirve para pagar impuestos.", { ir: "caja-bancos", etiqueta: "Ver cuentas" }] },
  flujoNeto: { titulo: "Flujo neto", bloques: [{ formula: "Lo que entró − lo que salió" }, "Puede ser negativo aunque haya ganancia, si aún no te pagan."] },
  porCobrar: { titulo: "Por cobrar", bloques: ["Lo que falta que te paguen los clientes, sin contar la detracción que depositan en el BN."] },
  porPagar: { titulo: "Por pagar", bloques: ["Lo que debes a proveedores y arrendadores, sin sus detracciones ni retenciones."] },
  vencido: { titulo: "Vencido", bloques: ["Saldos cuya fecha de pago ya pasó. Al contado, la fecha es la de emisión; a crédito, la de cada cuota."] },
  antiguedad: { titulo: "Antigüedad", bloques: ["Reparte el saldo según los días de atraso. Cuanto más abajo, más difícil de cobrar. Los pagos cubren primero la cuota más antigua."] },
  detraccionPorRecibir: { titulo: "Detracciones por recibir", bloques: ["Lo que tus clientes aún deben depositar en tu cuenta del Banco de la Nación. Plazo tope que usa el ERP: 5.º día hábil del mes siguiente a la emisión (sin feriados)."] },
  detraccionProveedores: { titulo: "Detracciones de proveedores", bloques: ["Lo que debes depositar en la cuenta del BN de cada proveedor. Se registra desde Pagos del documento."] },
  detraccionPorDepositar: {
    titulo: "Detracciones por depositar",
    bloques: [
      "Aparecen solo cuando un cliente te pagó el 100 %, con la detracción incluida.",
      { pasos: ["Deposítala en tu cuenta del Banco de la Nación.", "Regístrala aquí: cuenta de la que sale, cuenta del BN y número de operación."] },
      "Es un traslado: baja una cuenta y sube la otra. No es un gasto.",
      { aviso: "Plazo: 5.º día hábil siguiente a recibir el total. El ERP no descuenta feriados." },
    ],
  },
  costoGasto: { titulo: "Costo de venta y gasto operativo", bloques: ["Costo de venta: compras para lo que vendes. Gasto operativo: lo demás (luz, oficina…). Lo decide la categoría del documento, en Cuentas por pagar y en el Libro Mayor. Si el documento no tiene categoría, se usa la casilla «Afecta la comercialización» del proveedor."] },
  detraccionFactura: {
    titulo: "Detracción (SPOT)",
    bloques: [
      "Aplica a facturas de más de S/ 700 por servicios sujetos. El cliente te paga el neto y deposita el resto en tu cuenta del BN.",
      { formula: "Neto = total − detracción" },
      "Ejemplo: S/ 1,180 al 12 %. Detracción S/ 141.60; neto S/ 1,038.40.",
      { aviso: "Ante la duda sobre el código, consulta a tu contador." },
    ],
  },
  formaPago: { titulo: "Contado o crédito", bloques: ["Se informa a SUNAT. A crédito, indica las cuotas: deben sumar el neto (sin detracción) y vencer después de hoy."] },
  moneda: { titulo: "Moneda", bloques: ["En dólares se guarda el tipo de cambio venta SUNAT del día. La detracción siempre se calcula en soles."] },
  motivoNota: { titulo: "Motivo de la nota", bloques: ["Los que dicen «anula todo» copian el comprobante completo. El resto afecta solo a los ítems que escribas, con su valor sin IGV."] },
  columnaSunat: { titulo: "Estado en SUNAT", bloques: [{ estados: [["green", "ACEPTADO", "Válido."], ["red", "RECHAZADO", "No válido: emite otro."], ["orange", "ERROR", "Sin respuesta: reenvía."], ["yellow", "PENDIENTE", "Envío sin terminar."]] }, "«Consulta» es el resultado de la última vez que pulsaste Verificar."] },
  columnaCobro: { titulo: "Estado del cobro", bloques: [{ estados: ESTADOS_SALDO }] },
  tipoCobro: {
    titulo: "Tipo de pago",
    bloques: [{ lista: [
      "Cobro: dinero que entra a tu cuenta.",
      "Detracción: depósito del cliente en tu cuenta del BN, en soles. El monto va redondeado al sol hacia arriba (S/ 141.60 → S/ 142).",
      "Retención: 3 % que el cliente paga a SUNAT. No entra a tu caja.",
    ] }],
  },
  cuentaMovimiento: { titulo: "Cuenta del movimiento", bloques: ["Dónde entró o de dónde salió el dinero. Si la cuenta es de otra moneda, indica el tipo de cambio o déjalo vacío para usar el de SUNAT."] },
  tipoDocumento: { titulo: "Tipo de documento", bloques: [{ lista: ["Factura, recibo por honorarios y nota de débito: exigen proveedor con RUC.", "Nota de venta: sin comprobante válido; no deducible y con correlativo propio (NV-000001)."] }] },
  igvCompra: { titulo: "IGV", bloques: ["Se calcula como 18 % incluido en el total. Corrígelo si el documento trae otro monto o está exonerado."] },
  vinculos: { titulo: "Vínculos", bloques: ["Proyecto: suma a su gasto real. Orden de compra y almacén: permiten saber si la mercadería ya llegó."] },
  saldoInicial: { titulo: "Saldo inicial", bloques: ["Dinero que tenía la cuenta al empezar ese día. Los movimientos anteriores no cuentan."] },
  conciliacion: { titulo: "Conciliación", bloques: ["Compara cuántos gastos tienen su comprobante adjunto. No verifica el extracto del banco."] },
  resultado: { titulo: "Resultado del periodo", bloques: [{ formula: "Ventas − costo de venta − gasto operativo" }, "Sin IGV y sin impuesto a la renta."] },
  saldoFinalFlujo: { titulo: "Saldo final acumulado", bloques: ["Saldo inicial del mes más lo que entró menos lo que salió. Debe acercarse a lo que ves en Caja y Bancos."] },
  porcentajeCobrado: { titulo: "% cobrado", bloques: ["Parte de lo facturado en el periodo que ya no está pendiente. Incluye retenciones."] },
};
