import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { ArrowRight, ChevronLeft, ChevronRight, CircleHelp } from "lucide-react";
import useAuth from "../../auth/useAuth";
import useModulosHabilitados from "../../hooks/useModulosHabilitados";
import Badge from "../ui/Badge";
import { CONCEPTOS, PANTALLAS as FINANZAS, PROCESO } from "./contenidoFinanzas";
import { PANTALLAS_OPERACION } from "./contenidoOperacion";
import styles from "./Ayuda.module.scss";

const PANTALLAS = { ...FINANZAS, ...PANTALLAS_OPERACION };
const ANCHO = 340;
const MARGEN = 12;

// Mapa del proceso: la etapa actual va resaltada.
function Proceso({ actual }) {
  return (
    <ol className={styles.proceso} aria-label="Proceso de Finanzas">
      {PROCESO.map(([id, etiqueta]) => (
        <li key={id} className={id === actual ? styles.procesoActual : ""} aria-current={id === actual ? "step" : undefined}>
          {etiqueta}
        </li>
      ))}
    </ol>
  );
}

function Bloque({ bloque, irA }) {
  if (typeof bloque === "string") return <p>{bloque}</p>;
  if (bloque.proceso) return <Proceso actual={bloque.proceso} />;
  if (bloque.pasos) return <ol className={styles.pasos}>{bloque.pasos.map((t) => <li key={t}>{t}</li>)}</ol>;
  if (bloque.lista) return <ul className={styles.lista}>{bloque.lista.map((t) => <li key={t}>{t}</li>)}</ul>;
  if (bloque.aviso) return <p className={styles.aviso}>{bloque.aviso}</p>;
  if (bloque.formula) return <p className={styles.formula}>{bloque.formula}</p>;
  if (bloque.estados) {
    return (
      <dl className={styles.estados}>
        {bloque.estados.map(([tono, nombre, texto]) => (
          <div key={nombre}>
            <dt><Badge tone={tono}>{nombre}</Badge></dt>
            <dd>{texto}</dd>
          </div>
        ))}
      </dl>
    );
  }
  if (bloque.ir) {
    return irA(bloque.ir) && (
      <button type="button" className={styles.ir} onClick={irA(bloque.ir)}>
        {bloque.etiqueta} <ArrowRight size={13} />
      </button>
    );
  }
  return null;
}

// Posición del globo: debajo del «?» y, si no cabe, encima; siempre dentro de la ventana.
function ubicar(boton, panel) {
  const b = boton.getBoundingClientRect();
  const ancho = Math.min(ANCHO, window.innerWidth - MARGEN * 2);
  const left = Math.min(Math.max(b.left - 16, MARGEN), window.innerWidth - ancho - MARGEN);
  const abajo = window.innerHeight - b.bottom - MARGEN - 6;
  const arriba = b.top - MARGEN - 6;
  const alto = panel.scrollHeight + 2;
  const haciaArriba = alto > abajo && arriba > abajo;
  const maxHeight = Math.max(Math.min(haciaArriba ? arriba : abajo, 480), 140);
  const origen = `${b.left + b.width / 2 - left}px ${haciaArriba ? "100%" : "0"}`;
  return {
    left, width: ancho, maxHeight, transformOrigin: origen,
    ...(haciaArriba ? { bottom: window.innerHeight - b.top + 6 } : { top: b.bottom + 6 }),
  };
}

/** Signo de interrogación con ayuda contextual.
 *  pantalla: clave de PANTALLAS → menú de temas.
 *  concepto: clave de CONCEPTOS → explicación directa de un término.
 *  inverso: para fondos de color. */
export default function Ayuda({ pantalla, concepto, inverso = false }) {
  const contenido = pantalla ? PANTALLAS[pantalla] : CONCEPTOS[concepto];
  const [abierta, setAbierta] = useState(false);
  const [tema, setTema] = useState(null); // id del tema elegido en el menú
  const [estilo, setEstilo] = useState(null);
  const boton = useRef(null);
  const panel = useRef(null);
  const idPanel = useId();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { habilitados } = useModulosHabilitados();

  const cerrar = useCallback((devolverFoco = true) => {
    setAbierta(false);
    setTema(null);
    setEstilo(null);
    if (devolverFoco) boton.current?.focus({ preventScroll: true });
  }, []);

  // Se mide al abrir y al cambiar de tema (cada tema tiene otro alto).
  useLayoutEffect(() => {
    if (abierta && boton.current && panel.current) setEstilo(ubicar(boton.current, panel.current));
  }, [abierta, tema]);

  useEffect(() => {
    if (!abierta) return undefined;
    const fuera = (e) => {
      if (!panel.current?.contains(e.target) && !boton.current?.contains(e.target)) cerrar(false);
    };
    // En captura: Escape cierra la ayuda sin cerrar también el panel lateral de detrás.
    const tecla = (e) => {
      if (e.key !== "Escape") return;
      e.stopImmediatePropagation();
      cerrar();
    };
    // Si la página se mueve, el globo sigue al «?»; si este sale de la vista, se cierra.
    const mover = (e) => {
      if (!boton.current || !panel.current) return;
      if (e.target instanceof Node && panel.current.contains(e.target)) return; // desplazamiento dentro del globo
      const b = boton.current.getBoundingClientRect();
      const visible = b.bottom > 0 && b.top < window.innerHeight && b.right > 0 && b.left < window.innerWidth;
      if (visible) setEstilo(ubicar(boton.current, panel.current));
      else cerrar(false);
    };
    document.addEventListener("pointerdown", fuera, true);
    window.addEventListener("keydown", tecla, true);
    window.addEventListener("scroll", mover, true);
    window.addEventListener("resize", mover);
    return () => {
      document.removeEventListener("pointerdown", fuera, true);
      window.removeEventListener("keydown", tecla, true);
      window.removeEventListener("scroll", mover, true);
      window.removeEventListener("resize", mover);
    };
  }, [abierta, cerrar]);

  // El foco entra al globo para usarlo con teclado (ya ubicado: oculto no puede recibirlo).
  const ubicado = !!estilo;
  useEffect(() => {
    if (abierta && ubicado) (panel.current?.querySelector("[data-foco]") ?? panel.current)?.focus({ preventScroll: true });
  }, [abierta, ubicado, tema]);

  if (!contenido) return null;

  const temas = contenido.temas;
  const elegido = temas?.find((t) => t.id === tema);
  const bloques = elegido?.bloques ?? contenido.bloques;
  const irA = (seg) => (!habilitados || habilitados.has(seg) || seg === "finanzas"
    ? () => { cerrar(false); navigate(`/erp/${user?.role?.toLowerCase()}/${seg}`); }
    : null);

  const flechas = (e) => {
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
    const items = [...panel.current.querySelectorAll("[role=menuitem]")];
    if (!items.length) return;
    e.preventDefault();
    const i = items.indexOf(document.activeElement);
    const destino = e.key === "Home" ? 0 : e.key === "End" ? items.length - 1
      : (i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
    items[destino].focus();
  };

  return (
    <>
      <button
        ref={boton}
        type="button"
        className={`${styles.boton} ${inverso ? styles.inverso : ""}`}
        aria-label={`Ayuda: ${contenido.titulo}`}
        aria-haspopup="dialog"
        aria-expanded={abierta}
        aria-controls={abierta ? idPanel : undefined}
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); if (abierta) cerrar(); else setAbierta(true); }}
        onKeyDown={(e) => e.stopPropagation()}
      >
        <CircleHelp size={pantalla ? 18 : 14} aria-hidden="true" />
      </button>
      {abierta && createPortal(
        <div
          ref={panel}
          id={idPanel}
          role="dialog"
          aria-label={`Ayuda: ${contenido.titulo}`}
          tabIndex={-1}
          className={styles.panel}
          style={estilo ?? { left: 0, top: 0, width: ANCHO, visibility: "hidden" }}
          onKeyDown={flechas}
          onClick={(e) => e.stopPropagation()}
        >
          <div className={styles.cabecera}>
            {elegido && (
              <button type="button" className={styles.volver} data-foco onClick={() => setTema(null)} aria-label="Volver a los temas">
                <ChevronLeft size={16} />
              </button>
            )}
            <strong>{elegido?.titulo ?? contenido.titulo}</strong>
          </div>
          {temas && !elegido ? (
            <>
              {contenido.resumen && <p className={styles.resumen}>{contenido.resumen}</p>}
              <div role="menu" aria-label="Temas de ayuda" className={styles.menu}>
                {temas.map((t, i) => (
                  <button key={t.id} type="button" role="menuitem" className={styles.item} {...(i === 0 && { "data-foco": true })} onClick={() => setTema(t.id)}>
                    {t.titulo} <ChevronRight size={14} aria-hidden="true" />
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className={styles.cuerpo}>
              {bloques.map((b, i) => <Bloque key={i} bloque={b} irA={irA} />)}
            </div>
          )}
        </div>,
        document.body
      )}
    </>
  );
}
