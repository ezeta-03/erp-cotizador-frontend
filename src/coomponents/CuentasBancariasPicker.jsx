import fd from "./finanzasDrawer.module.scss";
// Cuentas de la empresa que se imprimen en una cotización o factura para que
// el cliente pague. value: ids elegidos.
const MONEDA = { PEN: "S/", USD: "US$" };

export default function CuentasBancariasPicker({ cuentas, value = [], onChange, titulo = "Cuentas para el pago (se imprimen en el PDF)" }) {
  if (!cuentas) return null;
  const elegidas = new Set(value);
  const alternar = (id) => onChange(elegidas.has(id) ? value.filter((x) => x !== id) : [...value, id]);

  return (
    <fieldset className={fd.fieldset}>
      <legend className={fd.leyenda}>{titulo}</legend>
      {cuentas.length === 0 ? (
        <span className={fd.nota}>
          No hay cuentas bancarias registradas. Contabilidad las crea en Caja y Bancos.
        </span>
      ) : (
        <div className={fd.pilaCasillas}>
          {cuentas.map((c) => (
            <label key={c.id} className={fd.casilla}>
              <input type="checkbox" checked={elegidas.has(c.id)} onChange={() => alternar(c.id)} />
              <span className={fd.casillaTexto}>
                {c.tipo === "DETRACCIONES" ? "Detracciones — Banco de la Nación" : c.nombre}{" "}
                <span className={fd.tenue}>({MONEDA[c.moneda] || c.moneda})</span>
                <span className={fd.casillaDetalle}>
                  {[c.numero && `N.° ${c.numero}`, c.cci && `CCI ${c.cci}`].filter(Boolean).join(" · ") || "Sin número registrado"}
                </span>
              </span>
            </label>
          ))}
        </div>
      )}
    </fieldset>
  );
}
