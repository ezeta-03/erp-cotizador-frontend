import React, { useEffect, useRef } from 'react';
import { Chart, registerables } from 'chart.js';
import { token } from '../styles/tokens';
import styles from './Charts.module.scss';
import { soles, solesCompacto } from "../utils/formato";

Chart.register(...registerables);

function chartColors() {
  return {
    text1:        token('--color-text1'),
    text2:        token('--color-text3'),
    gridLine:     token('--color-border2'),
    pendiente:    token('--color-border'),
    tooltipBg:    token('--color-surface'),
    tooltipBorder:token('--color-border'),
    acento:       token('--chart-1'),
    gris:         token('--chart-5'),
    grisOscuro:   token('--chart-3'),
  };
}

// Sin animación en ningún gráfico (ni al entrar ni al pasar el cursor).
const SIN_ANIMACION = { animation: false, transitions: { active: { animation: { duration: 0 } } } };
// Ejes sin línea ni marcas; solo la cuadrícula horizontal muy tenue.
const EJE_X = (c) => ({ grid: { display: false }, border: { display: false }, ticks: { color: c.text2, font: { size: 11 } } });
const EJE_Y = (c, extra = {}) => ({
  beginAtZero: true,
  grid: { color: c.gridLine, drawTicks: false },
  border: { display: false },
  ticks: { color: c.text2, font: { size: 11 }, padding: 8, callback: (v) => solesCompacto(v) },
  ...extra,
});

// ── DonutChart ─────────────────────────────────────────────────────────────
export function DonutChart({ meta, avance, titulo = 'Meta Mensual' }) {
  const chartRef = useRef(null);
  const chartInstance = useRef(null);


  useEffect(() => {
    if (!chartRef.current) return;
    if (chartInstance.current) chartInstance.current.destroy();

    const ctx = chartRef.current.getContext('2d');
    const restante = Math.max(meta - avance, 0);
    const porcentaje = meta > 0 ? (avance / meta) * 100 : 0;
    const c = chartColors();

    const colorAprobado = c.acento;

    chartInstance.current = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['Aprobado', 'Pendiente'],
        datasets: [{
          data: [avance, restante],
          backgroundColor: [colorAprobado, c.gris],
          borderWidth: 0,
          cutout: '75%',
          borderRadius: 2,
        }],
      },
      options: {
        ...SIN_ANIMACION,
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
          legend: {
            display: true,
            position: 'bottom',
            labels: {
              padding: 15,
              font: { size: 12 },
              usePointStyle: true,
              color: c.text2,
            },
          },
          tooltip: {
            backgroundColor: c.tooltipBg,
            titleColor: c.text1,
            bodyColor: c.text2,
            borderColor: c.tooltipBorder,
            borderWidth: 1,
            callbacks: {
              label: (context) => {
                const label = context.label || '';
                const value = soles(context.raw);
                return `${label}: ${value}`;
              },
            },
          },
        },
      },
      plugins: [{
        id: 'centerText',
        beforeDraw: (chart) => {
          const { width, height, ctx: c2 } = chart;
          c2.restore();
          c2.font = 'bold 24px sans-serif';
          c2.textAlign = 'center';
          c2.textBaseline = 'middle';
          c2.fillStyle = c.text1;
          c2.fillText(`${porcentaje.toFixed(1)}%`, width / 2, height / 2 - 10);
          c2.font = '12px sans-serif';
          c2.fillStyle = c.text2;
          c2.fillText('Completado', width / 2, height / 2 + 15);
          c2.save();
        },
      }],
    });

    return () => { if (chartInstance.current) chartInstance.current.destroy(); };
  }, [meta, avance]);

  return (
    <div className={styles.donutWrap}>
      <h3 className={styles.tituloCentrado}>
        {titulo}
      </h3>
      <canvas ref={chartRef} />
      <div className={styles.donutDatos}>
        <p className={styles.donutDato}>
          Meta: {soles(meta)}
        </p>
        <p className={styles.donutDato}>
          Aprobado: {soles(avance)}
        </p>
      </div>
    </div>
  );
}

const fmt = (v) => soles(v);

// ── ProveedoresChart: área apilada por proveedor ───────────────────────────
export function ProveedoresChart({ data, anio }) {
  const chartRef      = useRef(null);
  const chartInstance = useRef(null);


  useEffect(() => {
    if (!chartRef.current) return;
    if (chartInstance.current) chartInstance.current.destroy();
    chartInstance.current = null;

    const rawDatasets = data?.datasets;
    if (!Array.isArray(rawDatasets) || rawDatasets.length === 0) return;

    const ctx    = chartRef.current.getContext('2d');
    const c      = chartColors();
    const labels = data.meses.map(m => m.label);

    // La serie con mayor total va en el acento; las demás, en grises.
    const totales = rawDatasets.map(ds => ds.data.reduce((a, v) => a + v, 0));
    const clave   = totales.indexOf(Math.max(...totales));
    const grises  = [c.grisOscuro, c.gris];
    let g = 0;
    const datasets = rawDatasets.map((ds, i) => {
      const color = i === clave ? c.acento : grises[g++ % grises.length];
      const ultimo = ds.data.length - 1;
      return {
        label:            ds.codigo,
        data:             ds.data,
        borderColor:      color,
        backgroundColor:  color,
        borderWidth:      i === clave ? 2 : 1.5,
        fill:             false,
        tension:          0.35,
        pointRadius:      ds.data.map((_, k) => (k === ultimo ? 3 : 0)),
        pointHoverRadius: 4,
        pointBackgroundColor: color,
        pointBorderWidth:     0,
        order:            i === clave ? 0 : 1,
        _ubicacion: ds.ubicacion,
        _ciudad:    ds.ciudad,
      };
    });

    chartInstance.current = new Chart(ctx, {
      type: 'line',
      data: { labels, datasets },
      options: {
        ...SIN_ANIMACION,
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            display: true,
            position: 'bottom',
            labels: {
              usePointStyle: true,
              pointStyle: 'rect',
              padding: 10,
              font: { size: 11 },
              color: c.text2,
              boxWidth: 8,
            },
          },
          tooltip: {
            backgroundColor: c.tooltipBg,
            titleColor:  c.text1,
            bodyColor:   c.text2,
            borderColor: c.tooltipBorder,
            borderWidth: 1,
            callbacks: {
              label: (item) => {
                if (item.raw === 0) return null;
                const ds = rawDatasets[item.datasetIndex];
                const loc = ds.ciudad || ds.ubicacion.split(' - ')[0];
                return `${ds.codigo} (${loc}): ${fmt(item.raw)}`;
              },
              footer: (items) => {
                const total = items.reduce((s, i) => s + i.raw, 0);
                return total > 0 ? `Total: ${fmt(total)}` : '';
              },
            },
          },
        },
        scales: {
          x: EJE_X(c),
          y: EJE_Y(c),
        },
      },
    });

    return () => {
      if (chartInstance.current) { chartInstance.current.destroy(); chartInstance.current = null; }
    };
  }, [data]);

  const sinDatos = !Array.isArray(data?.datasets) || data.datasets.length === 0;

  return (
    <div className={styles.columna}>
      <div className={styles.cabecera}>
        <h3 className={styles.titulo}>
          Costo por proveedor — {anio}
        </h3>
        <p className={styles.subtitulo}>
          cuotas pendientes · clic en leyenda para aislar
        </p>
      </div>
      <div className={styles.lienzo}>
        <canvas ref={chartRef} style={{ display: sinDatos ? 'none' : 'block' }} />
        {sinDatos && (
          <div className={styles.vacio}>
            Sin cuotas pendientes para {anio}
          </div>
        )}
      </div>
    </div>
  );
}

// ── TotalMensualChart: línea simple del gasto total mensual ────────────────
export function TotalMensualChart({ data, anio }) {
  const chartRef      = useRef(null);
  const chartInstance = useRef(null);


  useEffect(() => {
    if (!chartRef.current) return;
    if (chartInstance.current) chartInstance.current.destroy();
    chartInstance.current = null;

    const rawDatasets = data?.datasets;
    if (!Array.isArray(rawDatasets) || rawDatasets.length === 0) return;

    const ctx    = chartRef.current.getContext('2d');
    const c      = chartColors();
    const labels = data.meses.map(m => m.label);

    const totales = data.meses.map((_, i) =>
      parseFloat(rawDatasets.reduce((sum, ds) => sum + ds.data[i], 0).toFixed(2))
    );

    const maxIdx = totales.indexOf(Math.max(...totales));
    const color  = c.acento;

    chartInstance.current = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label:                'Total mensual',
          data:                 totales,
          borderColor:          color,
          backgroundColor:      color,
          borderWidth:          2,
          fill:                 false,
          tension:              0.3,
          pointRadius:          totales.map((_, i) => i === maxIdx ? 4 : 0),
          pointHoverRadius:     4,
          pointBackgroundColor: totales.map((_, i) => i === maxIdx ? token('--color-danger') : color),
          pointBorderWidth:     0,
        }],
      },
      options: {
        ...SIN_ANIMACION,
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: c.tooltipBg,
            titleColor:  c.text1,
            bodyColor:   c.text2,
            borderColor: c.tooltipBorder,
            borderWidth: 1,
            callbacks: {
              label: (item) => `Total: ${fmt(item.raw)}`,
            },
          },
        },
        scales: {
          x: EJE_X(c),
          y: EJE_Y(c),
        },
      },
    });

    return () => {
      if (chartInstance.current) { chartInstance.current.destroy(); chartInstance.current = null; }
    };
  }, [data]);

  const sinDatos = !Array.isArray(data?.datasets) || data.datasets.length === 0;

  return (
    <div className={styles.columna}>
      <div className={styles.cabecera}>
        <h3 className={styles.titulo}>
          Total mensual — {anio}
        </h3>
        <p className={styles.subtitulo}>
          pico marcado en rojo
        </p>
      </div>
      <div className={`${styles.lienzo} ${styles.lienzoTotal}`}>
        <canvas ref={chartRef} style={{ display: sinDatos ? 'none' : 'block' }} />
        {sinDatos && (
          <div className={styles.vacio}>
            Sin datos para {anio}
          </div>
        )}
      </div>
    </div>
  );
}

// ── ProveedoresKPI: panel de totales anuales por proveedor ─────────────────
export function ProveedoresKPI({ data, anio }) {
  if (!data?.resumen || data.resumen.length === 0) return null;

  const { resumen, totalPendiente, totalCancelado } = data;

  return (
    <div className={`${styles.columna} ${styles.columnaOculta}`}>
      {/* Encabezado */}
      <div className={styles.cabeceraAmplia}>
        <h3 className={styles.titulo}>
          Resumen anual — {anio}
        </h3>
        <p className={styles.subtitulo}>
          cuotas del año por proveedor
        </p>
      </div>

      {/* KPIs globales */}
      <div className={styles.kpisGlobales}>
        <div className={`${styles.kpiTotal} ${styles.kpiPendiente}`}>
          <p className={styles.kpiEtiqueta}>Pendiente</p>
          <p className={styles.kpiValor}>
            {solesCompacto(totalPendiente)}
          </p>
        </div>
        <div className={`${styles.kpiTotal} ${styles.kpiPagado}`}>
          <p className={styles.kpiEtiqueta}>Pagado</p>
          <p className={styles.kpiValor}>
            {solesCompacto(totalCancelado)}
          </p>
        </div>
      </div>

      {/* Lista por proveedor */}
      <div className={styles.listaProveedores}>
        {resumen.map(r => {
          const total    = r.pendiente + r.cancelado;
          const pctPagado = total > 0 ? (r.cancelado / total) * 100 : 0;
          const cuotasTotal = r.cuotasPendiente + r.cuotasCancelado;
          return (
            <div key={r.id} className={styles.proveedor}>
              {/* Fila superior */}
              <div className={styles.filaSuperior}>
                <div>
                  <span className={styles.codigo}>{r.codigo}</span>
                  <p className={styles.ciudad}>
                    {r.ciudad ? `${r.ciudad}` : r.ubicacion.split(' - ')[0]}
                  </p>
                </div>
                <div className={styles.colDerecha}>
                  <p className={styles.montoPendiente}>
                    {soles(r.pendiente)}
                  </p>
                  {r.cancelado > 0 && (
                    <p className={styles.montoPagado}>
                      +{soles(r.cancelado)} pagado
                    </p>
                  )}
                </div>
              </div>
              {/* Barra progreso */}
              <div className={styles.progresoFila}>
                <div className={styles.progresoTrack}>
                  <div className={styles.progresoBarra} style={{ width: `${pctPagado}%` }} />
                </div>
                <span className={styles.cuotas}>
                  {r.cuotasCancelado}/{cuotasTotal} cuotas
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── LineChart ───────────────────────────────────────────────────────────────
export function LineChart({ data }) {
  const chartRef = useRef(null);
  const chartInstance = useRef(null);


  useEffect(() => {
    if (!chartRef.current || !data) return;
    if (chartInstance.current) chartInstance.current.destroy();

    const ctx = chartRef.current.getContext('2d');
    const c = chartColors();

    const labels   = data.map(d => `Día ${d.dia}`);
    const enviadas = data.map(d => d.totalEnviadas);
    const aprobadas = data.map(d => d.totalAprobadas);

    chartInstance.current = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Cotizaciones Enviadas',
            data: enviadas,
            borderColor: c.grisOscuro,
            backgroundColor: c.grisOscuro,
            borderWidth: 1.5,
            fill: false,
            tension: 0.3,
            pointRadius: enviadas.map((_, k) => (k === enviadas.length - 1 ? 3 : 0)),
            pointHoverRadius: 4,
            pointBorderWidth: 0,
          },
          {
            label: 'Cotizaciones Aprobadas',
            data: aprobadas,
            borderColor: c.acento,
            backgroundColor: c.acento,
            borderWidth: 2,
            fill: false,
            tension: 0.3,
            pointRadius: aprobadas.map((_, k) => (k === aprobadas.length - 1 ? 3 : 0)),
            pointHoverRadius: 4,
            pointBorderWidth: 0,
          },
        ],
      },
      options: {
        ...SIN_ANIMACION,
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            display: true,
            position: 'top',
            align: 'end',
            labels: {
              usePointStyle: true,
              pointStyle: 'rect',
              padding: 12,
              font: { size: 11 },
              color: c.text2,
            },
          },
          tooltip: {
            backgroundColor: c.tooltipBg,
            titleColor: c.text1,
            bodyColor: c.text2,
            borderColor: c.tooltipBorder,
            borderWidth: 1,
            callbacks: {
              label: (context) => {
                const label = context.dataset.label || '';
                const value = soles(context.raw);
                return `${label}: ${value}`;
              },
            },
          },
        },
        scales: {
          y: EJE_Y(c),
          x: {
            ...EJE_X(c),
            ticks: { color: c.text2, font: { size: 11 }, maxRotation: 45, minRotation: 45 },
          },
        },
      },
    });

    return () => { if (chartInstance.current) chartInstance.current.destroy(); };
  }, [data]);

  return (
    <div className={styles.columna}>
      <h3 className={styles.tituloLinea}>
        Cotizaciones del Mes
      </h3>
      <div className={`${styles.lienzo} ${styles.lienzoLinea}`}>
        <canvas ref={chartRef} />
      </div>
    </div>
  );
}
