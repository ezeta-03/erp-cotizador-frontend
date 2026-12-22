// La cotización guarda el precio final de cada ítem, no el margen. Se recupera
// comparándolo con el costo del catálogo: como cada precio está redondeado al
// centavo, cada ítem admite un rango de márgenes; vale el número más redondo que
// cae en todos. Devuelve null si no hay ninguno (el catálogo cambió desde que se
// cotizó).
export function margenDeItems(items) {
  const conCosto = items.filter((i) => i.precioBase > 0);
  if (conCosto.length === 0) return null;
  const margen = (precio, base) => (precio / base - 1) * 100;
  const tolerancia = 0.0050001; // medio centavo
  const min = Math.max(0, ...conCosto.map((i) => margen(i.precio - tolerancia, i.precioBase)));
  const max = Math.min(...conCosto.map((i) => margen(i.precio + tolerancia, i.precioBase)));
  for (const decimales of [0, 1, 2, 3, 4]) {
    const paso = 10 ** decimales;
    const redondo = Math.round(((min + max) / 2) * paso) / paso;
    if (redondo >= min && redondo <= max) return redondo;
  }
  return null;
}
