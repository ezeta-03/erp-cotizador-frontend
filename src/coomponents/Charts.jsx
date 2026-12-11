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
  };
}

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

    let colorAprobado = token('--color-danger');
    if (porcentaje >= 100) colorAprobado = token('--color-success');
    else if (porcentaje >= 70) colorAprobado = token('--color-warning');

    chartInstance.current = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['Aprobado', 'Pendiente'],
        datasets: [{
          data: [avance, restante],
          backgroundColor: [colorAprobado, c.pendiente],
          borderWidth: 0,
          cutout: '75%',
          borderRadius: 4,
        }],
      },
      options: {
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

// ── Paleta compartida ──────────────────────────────────────────────────────
// Serie categórica fija (canvas no lee var(--x)); arranca con los tokens de marca y semánticos.
// El primer color es el acento de la marca activa (Zaazmago / Netwise).
// Entradas: nombre de token (--x) o hex fijo cuando el tema no tiene token equivalente.
const PALETTE = [
  '--color-accent','--color-info','--color-success','--color-violet','--color-danger',
  '--color-teal','--color-warning','#db2777','#65a30d','#7c3aed',
];
const colorPaleta = (c) => (c.startsWith('--') ? token(c) : c);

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

    const datasets = rawDatasets.map((ds, i) => {
      const color = colorPaleta(PALETTE[i % PALETTE.length]);
      return {
        label:            ds.codigo,
        data:             ds.data,
        borderColor:      color,
        backgroundColor:  color + ('25'),
        borderWidth:      2,
        fill:             true,
        tension:          0.35,
        pointRadius:      ds.data.map(v => v > 0 ? 3 : 0),
        pointHoverRadius: 6,
        pointBackgroundColor: color,
        pointBorderColor:     token('--color-surface'),
        pointBorderWidth:     1.5,
        _ubicacion: ds.ubicacion,
        _ciudad:    ds.ciudad,
      };
    });

    chartInstance.current = new Chart(ctx, {
      type: 'line',
      data: { labels, datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            display: true,
            position: 'bottom',
            labels: {
              usePointStyle: true,
              pointStyle: 'circle',
              padding: 10,
              font: { size: 10.5 },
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
          x: {
            grid: { display: false },
            ticks: { color: c.text2, font: { size: 11 } },
          },
          y: {
            stacked:     true,
            beginAtZero: true,
            grid: { color: c.gridLine },
            ticks: {
              color: c.text2,
              callback: (v) => solesCompacto(v),
            },
          },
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
    const color  = token('--color-violet');

    chartInstance.current = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label:                'Total mensual',
          data:                 totales,
          borderColor:          color,
          backgroundColor:      `${color}14`,
          borderWidth:          2.5,
          fill:                 true,
          tension:              0.4,
          pointRadius:          totales.map((v, i) => i === maxIdx ? 6 : v > 0 ? 3.5 : 0),
          pointHoverRadius:     7,
          pointBackgroundColor: totales.map((_, i) => i === maxIdx ? token('--color-danger') : color),
          pointBorderColor:     token('--color-surface'),
          pointBorderWidth:     2,
        }],
      },
      options: {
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
          x: {
            grid: { display: false },
            ticks: { color: c.text2, font: { size: 11 } },
          },
          y: {
            beginAtZero: true,
            grid: { color: c.gridLine },
            ticks: {
              color: c.text2,
              callback: (v) => solesCompacto(v),
            },
          },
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
            borderColor: token('--color-violet'),
            backgroundColor: `${token('--color-violet')}1a`,
            borderWidth: 3,
            fill: true,
            tension: 0.4,
            pointRadius: 0,
            pointHoverRadius: 6,
            pointBackgroundColor: token('--color-violet'),
          },
          {
            label: 'Cotizaciones Aprobadas',
            data: aprobadas,
            borderColor: token('--color-teal'),
            backgroundColor: `${token('--color-teal')}1a`,
            borderWidth: 3,
            fill: true,
            tension: 0.4,
            pointRadius: 0,
            pointHoverRadius: 6,
            pointBackgroundColor: token('--color-teal'),
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            display: true,
            position: 'top',
            labels: {
              usePointStyle: true,
              padding: 15,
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
          y: {
            beginAtZero: true,
            grid: { color: c.gridLine },
            ticks: {
              color: c.text2,
              callback: (value) =>
                solesCompacto(value),
            },
          },
          x: {
            grid: { color: c.gridLine },
            ticks: {
              color: c.text2,
              maxRotation: 45,
              minRotation: 45,
            },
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
