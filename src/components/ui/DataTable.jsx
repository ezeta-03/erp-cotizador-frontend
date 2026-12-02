import { useState } from "react";
import { Search, X, ChevronLeft, ChevronRight } from "lucide-react";
import styles from "./DataTable.module.scss";

const PAGE_SIZES = [15, 25, 50];

/**
 * Barra de búsqueda + filtros con el mismo estilo.
 * search:  { value, onChange, placeholder }
 * filters: [{ label, value, onChange, options: [{ value, label }] }]
 * right:   nodo opcional alineado a la derecha (paginación, acciones…)
 */
export function TableToolbar({ search, filters = [], right }) {
  return (
    <div className={styles.toolbar}>
      <div className={styles.toolbarLeft}>
        {search && (
          <label className={`${styles.control} ${styles.searchControl}`}>
            <Search size={15} className={styles.searchIcon} />
            <input
              type="text"
              value={search.value}
              placeholder={search.placeholder || "Buscar…"}
              onChange={(e) => search.onChange(e.target.value)}
              aria-label={search.placeholder || "Buscar"}
            />
            {search.value && (
              <button type="button" className={styles.clearBtn} onClick={() => search.onChange("")} aria-label="Limpiar búsqueda">
                <X size={13} />
              </button>
            )}
          </label>
        )}
        {filters.map((f) => (
          <select
            key={f.label}
            className={styles.control}
            value={f.value}
            onChange={(e) => f.onChange(e.target.value)}
            aria-label={f.label}
            title={f.label}
          >
            {f.options.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        ))}
      </div>
      {right && <div className={styles.toolbarRight}>{right}</div>}
    </div>
  );
}

/**
 * Tabla con columnas fijas (table-layout: fixed), filas compactas y paginación
 * arriba a la derecha (15 / 25 / 50).
 *
 * columns: [{ key, label, width?, align?: "right", render?: (row, absIndex) => node }]
 * rows:    arreglo ya filtrado por el padre (la búsqueda/filtros viven en el padre
 *          y se pasan también en `search` / `filters` para mostrarlos en la barra).
 */
export default function DataTable({
  columns,
  rows,
  rowKey = "id",
  search,
  filters = [],
  empty = "Sin registros",
  footer,
  onRowClick,
  rowClassName,
}) {
  const [pageSize, setPageSize] = useState(PAGE_SIZES[0]);
  const [page, setPage] = useState(1);

  // Volver a la página 1 cuando cambian la búsqueda o los filtros.
  const resetSig = JSON.stringify([search?.value ?? null, filters.map((f) => f.value)]);
  const [prevSig, setPrevSig] = useState(resetSig);
  if (resetSig !== prevSig) {
    setPrevSig(resetSig);
    setPage(1);
  }

  const total = rows.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(page, totalPages);
  const start = (current - 1) * pageSize;
  const pageRows = rows.slice(start, start + pageSize);
  const from = total === 0 ? 0 : start + 1;
  const to = Math.min(start + pageSize, total);

  const pagination = (
    <>
      <span className={styles.range}>{from}–{to} de {total}</span>
      <div className={styles.pager}>
        <button
          type="button"
          className={styles.pagerBtn}
          onClick={() => setPage(Math.max(1, current - 1))}
          disabled={current <= 1}
          aria-label="Página anterior"
        >
          <ChevronLeft size={15} />
        </button>
        <span className={styles.pageNum}>{current} / {totalPages}</span>
        <button
          type="button"
          className={styles.pagerBtn}
          onClick={() => setPage(Math.min(totalPages, current + 1))}
          disabled={current >= totalPages}
          aria-label="Página siguiente"
        >
          <ChevronRight size={15} />
        </button>
      </div>
      <div className="sh-seg" role="group" aria-label="Filas por página">
        {PAGE_SIZES.map((s) => (
          <button
            key={s}
            type="button"
            className="sh-seg-btn"
            aria-pressed={s === pageSize}
            onClick={() => { setPageSize(s); setPage(1); }}
          >
            {s}
          </button>
        ))}
      </div>
    </>
  );

  return (
    <div className={styles.wrap}>
      <TableToolbar search={search} filters={filters} right={pagination} />
      <div className={styles.tableContainer}>
        <table className={styles.table}>
          <colgroup>
            {columns.map((c) => <col key={c.key} style={c.width ? { width: c.width } : undefined} />)}
          </colgroup>
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c.key} className={c.align === "right" ? styles.alignRight : undefined}>{c.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pageRows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className={styles.empty}>{empty}</td>
              </tr>
            ) : pageRows.map((row, i) => (
              <tr
                key={row[rowKey]}
                className={rowClassName ? rowClassName(row) : undefined}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                style={onRowClick ? { cursor: "pointer" } : undefined}
              >
                {columns.map((c) => (
                  <td
                    key={c.key}
                    className={c.align === "right" ? styles.alignRight : undefined}
                    title={typeof row[c.key] === "string" ? row[c.key] : undefined}
                  >
                    {c.render ? c.render(row, start + i) : row[c.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          {footer && (
            <tfoot>
              <tr>
                <td colSpan={columns.length} className={styles.footer}>{footer}</td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}
