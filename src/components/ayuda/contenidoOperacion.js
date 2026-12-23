// Ayuda contextual («?») de Ventas, Outdoor, Almacén, Compras, Proyectos y Administración.
// Mismos bloques que contenidoFinanzas.js. Si cambia una regla en el backend, actualizarla también aquí.

const OCUPACION_RESERVA = { id: "reserva", titulo: "¿La cotización aprobada aparta el panel?", bloques: [
  "No. Solo la reserva lo aparta, y la crea el administrador.",
  { pasos: [
    "Revisa en Ocupación que las fechas estén libres.",
    "Envía la cotización y espera la aprobación del cliente.",
    "Pide la reserva al administrador ese mismo día.",
  ] },
  { aviso: "El sistema no permite dos reservas del mismo panel en fechas que se cruzan." },
] };

export const PANTALLAS_OPERACION = {
  clientes: {
    titulo: "Clientes",
    resumen: "Datos, condición de pago y acceso al portal de cada cliente.",
    temas: [
      { id: "nuevo", titulo: "Registrar un cliente", bloques: [
        { pasos: [
          "Busca primero por nombre o documento.",
          "Si no existe, pulsa Nuevo cliente y completa sus datos.",
          "Define si paga al contado o a crédito, y cuántos días.",
          "Guarda y pulsa Invitar para darle acceso al portal.",
        ] },
        { aviso: "No puede haber dos clientes con el mismo documento." },
      ] },
      { id: "portal", titulo: "El acceso al portal", bloques: [
        "El cliente necesita su cuenta para aprobar cotizaciones: nadie de la empresa puede aprobar por él.",
        "La invitación llega a su correo y vence a las 24 horas. Si venció, pulsa Reinvitar.",
      ] },
    ],
  },
  cotizaciones: {
    titulo: "Cotizaciones",
    resumen: "Crear, enviar y corregir cotizaciones.",
    temas: [
      { id: "crear", titulo: "Crear una cotización", bloques: [
        { pasos: [
          "Pulsa Nueva Cotización y elige al cliente.",
          "Agrega productos o paneles, con medidas y cantidades.",
          "Revisa el margen y el IGV.",
          "Abre Vista Previa y genera. El cliente la verá en su portal.",
        ] },
        { aviso: "En productos por área, escribe la medida de una sola pieza. La cantidad va aparte." },
      ] },
      { id: "estados", titulo: "Qué significa cada estado", bloques: [
        { estados: [
          ["yellow", "Pendiente", "El cliente todavía no responde."],
          ["orange", "Renegociación", "El cliente la rechazó. Lee su comentario, corrige y reenvía."],
          ["blue", "Aprobada", "El cliente aceptó y se creó el proyecto."],
          ["green", "Facturada", "Ya tiene comprobante."],
        ] },
      ] },
      { id: "margen", titulo: "Usar un margen menor a 30 %", bloques: [
        { pasos: [
          "Escribe el margen y pulsa Solicitar Margen.",
          "Explica el motivo y envía la solicitud.",
          "Cuando el administrador responda, pulsa Verificar aprobación.",
        ] },
        { aviso: "No cierres la ventana mientras esperas: la aprobación vale solo para esa cotización abierta." },
      ] },
      { id: "cliente", titulo: "El cliente no puede aprobar", bloques: [
        { lista: [
          "Revisa en Clientes que su portal esté activo.",
          "Comprueba que sea su última cotización o una pendiente de respuesta: solo puede abrir esas.",
        ] },
        { ir: "clientes", etiqueta: "Ir a Clientes" },
      ] },
    ],
  },
  productos: {
    titulo: "Productos",
    resumen: "El catálogo que usa el cotizador de BTL. Solo el administrador lo edita.",
    temas: [
      { id: "precio", titulo: "Precio y margen", bloques: [
        "El precio del catálogo es el costo, sin margen ni IGV. El margen se suma en cada cotización.",
        { formula: "S/ 100.00 + 30 % = S/ 130.00 más IGV" },
      ] },
      { id: "tipo", titulo: "Por unidad o por área", bloques: [
        "Por unidad: se multiplica por la cantidad.",
        "Por área: el precio es por m² y se multiplica por ancho, alto y cantidad.",
      ] },
    ],
  },
  inventarioOutdoor: {
    titulo: "Inventario Outdoor",
    resumen: "Ubicaciones, medidas y precios. Solo el administrador las edita.",
    temas: [
      { id: "costos", titulo: "Qué precios se guardan", bloques: [
        { lista: [
          "Alquiler por mes: se multiplica por los meses cotizados.",
          "Producción e instalación: se cobran una vez, si el cliente las pide.",
        ] },
      ] },
      { id: "propiedad", titulo: "Propio o externo", bloques: [
        "Propio es de la empresa. Externo pertenece a otro: confirma con su dueño antes de ofrecerlo.",
      ] },
      OCUPACION_RESERVA,
    ],
  },
  ocupacion: {
    titulo: "Ocupación",
    resumen: "Qué ubicación está contratada, por quién y hasta cuándo.",
    temas: [
      { id: "leer", titulo: "Leer el calendario", bloques: [
        "Cada fila es una ubicación y cada barra, un contrato. Los espacios sin barra están libres.",
        "Cambia entre Paneles y Mupis, y usa los filtros para acotar la lista.",
      ] },
      OCUPACION_RESERVA,
    ],
  },
  proveedoresOutdoor: {
    titulo: "Proveedores Outdoor",
    resumen: "Contratos de los terrenos y espacios que alquilamos. Solo el administrador los edita.",
    temas: [
      { id: "cuotas", titulo: "Pagar las cuotas", bloques: [
        "Cada contrato genera sus cuotas mensuales. Finanzas las paga desde Cuentas por pagar y ahí elige la cuenta de la que sale el dinero.",
        { ir: "cuentas-por-pagar", etiqueta: "Ir a Cuentas por pagar" },
      ] },
      { id: "otros", titulo: "¿Y los demás proveedores?", bloques: [
        "Los de materiales y servicios se registran en Cuentas por pagar y se usan en Compras.",
      ] },
    ],
  },
  rentabilidad: {
    titulo: "Rentabilidad",
    resumen: "Cuánto cuesta y cuánto deja cada panel o mupi.",
    temas: [
      { id: "meses", titulo: "Mes 01 y Mes 02+", bloques: [
        "El primer mes incluye producción e instalación, por eso deja menos. Desde el segundo solo quedan los costos mensuales.",
      ] },
      { id: "minimo", titulo: "Precio mínimo", bloques: [
        "Compáralo con el precio del contrato. Si el contrato está por debajo, revísalo antes de renovar.",
      ] },
    ],
  },
  proyectos: {
    titulo: "Proyectos",
    resumen: "Cada venta aprobada se convierte en un proyecto.",
    temas: [
      { id: "origen", titulo: "De dónde salen", bloques: [
        "Se crean solos cuando el cliente aprueba una cotización. También puedes crear uno con Nuevo proyecto.",
        "El administrador cambia el estado y los responsables.",
      ] },
      { id: "montos", titulo: "Proyectado y asignado", bloques: [
        { lista: [
          "Proyectado: lo que se presupuestó.",
          "Asignado: lo que ya salió de almacén para el proyecto.",
        ] },
        { ir: "almacen", etiqueta: "Ir a Almacén" },
      ] },
    ],
  },
  almacen: {
    titulo: "Almacén",
    resumen: "Lo que hay, lo que entra y lo que sale.",
    temas: [
      { id: "salida", titulo: "Registrar una salida", bloques: [
        { lista: [
          "Salida: un solo ítem.",
          "Nueva orden: varios ítems, con PDF para firmar.",
        ] },
        "Las dos piden un proyecto. Si no hay stock suficiente, no se registran.",
      ] },
      { id: "entrada", titulo: "Registrar una entrada", bloques: [
        "La registra el administrador, con el número de guía o factura.",
        { aviso: "Si llegó por una orden de compra, recíbela desde Compras. Hacer las dos cosas duplica el stock." },
        { ir: "compras", etiqueta: "Ir a Compras" },
      ] },
      { id: "solicitudes", titulo: "Atender una solicitud", bloques: [
        "Llegan desde Seguimiento de Actividades.",
        { aviso: "Al aprobar, el stock baja en ese momento. Aprueba cuando el material salga." },
      ] },
    ],
  },
  compras: {
    titulo: "Compras",
    resumen: "Desde el ítem que falta hasta la mercadería recibida.",
    temas: [
      { id: "camino", titulo: "El camino de una compra", bloques: [
        { pasos: [
          "En Qué comprar, marca los ítems y genera la orden.",
          "Envíala a Finanzas. La aprueba o la rechaza con un motivo.",
          "Al llegar, pulsa Recibir mercadería e indica la guía o factura.",
          "Finanzas registra la factura en Cuentas por pagar.",
        ] },
      ] },
      { id: "aprobar", titulo: "¿Quién puede aprobar?", bloques: [
        "Finanzas o un administrador.",
        { aviso: "Quien crea la orden no puede aprobarla, aunque sea administrador." },
      ] },
      { id: "proveedores", titulo: "Tres proveedores por ítem", bloques: [
        "Se piden tres para comparar precios. Si faltan, puedes enviar la orden, pero Finanzas verá el aviso.",
        "Los precios van sin IGV; la orden lo suma.",
      ] },
      { id: "recibir", titulo: "Recibir la mercadería", bloques: [
        "Puedes recibir por partes. Al hacerlo sube el stock y se actualiza el costo del ítem.",
        { aviso: "No registres además una entrada en Almacén: duplicaría el stock." },
      ] },
    ],
  },
  usuarios: {
    titulo: "Usuarios",
    resumen: "Quién entra al ERP y qué puede ver.",
    temas: [
      { id: "invitar", titulo: "Dar acceso", bloques: [
        { pasos: [
          "Pulsa Invitar usuario, escribe sus datos y elige el rol.",
          "La persona crea su contraseña desde el correo que recibe.",
          "Si pasan 24 horas sin activarla, pulsa Reinvitar.",
        ] },
        "Los clientes se invitan desde Clientes.",
      ] },
      { id: "quitar", titulo: "Quitar acceso", bloques: [
        "Apaga Activo. La persona ya no podrá entrar y su historial se conserva.",
      ] },
      { id: "modulos", titulo: "Módulos por rol", bloques: [
        "Define qué opciones del menú ve cada rol.",
        { aviso: "Afecta a todos los usuarios de ese rol, no a una sola persona." },
      ] },
    ],
  },
  rrhh: {
    titulo: "Recursos humanos",
    resumen: "Asistencia, empleados y planilla del mes.",
    temas: [
      { id: "mes", titulo: "Los pasos del mes", bloques: [
        { pasos: [
          "Importa el archivo del reloj en Asistencia.",
          "Revisa faltas y tardanzas.",
          "En Planilla, calcula y ajusta otros descuentos.",
          "Cierra la planilla y registra el pago.",
        ] },
        { aviso: "Una planilla cerrada no se puede cambiar." },
      ] },
      { id: "calculo", titulo: "Cómo se calcula", bloques: [
        { lista: [
          "Falta: sueldo dividido entre 30, por día.",
          "Tardanza: por minuto, después de la tolerancia.",
          "Comisión: sobre lo cobrado en el mes, no sobre lo vendido.",
        ] },
      ] },
    ],
  },
};
