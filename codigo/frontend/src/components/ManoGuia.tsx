// Mano guía: una mano que viaja hasta un botón o carta y lo "toca" para mostrar qué hacer.
//
// Arte: emoji Noto "backhand index pointing up" (👆, tono medio claro), del mismo set Noto Emoji (Google, Apache 2.0)
// que ya usan las tarjetas de ingredientes y platos. Así la mano comparte estilo con las cartas y su anatomía es correcta:
//  - es una mano DERECHA vista por el DORSO (como cuando miras tu propia mano tocando la tablet);
//  - el pulgar asoma por la izquierda y los nudillos forman un arco (medio más alto, meñique más bajo);
//  - desde el dorso la uña del índice no se dibuja (el set Noto no la marca), así que nunca aparece en el lado equivocado.
// Cuando el objetivo está abajo (AYUDA, SÍ/NO) se usa el emoji hermano "backhand index pointing down" (👇): es la misma
// mano derecha por el dorso, dibujada apuntando hacia abajo (pulgar a la derecha). Nunca se voltea como espejo.
//
// Los objetivos se marcan en el DOM con data-guia="nombre"; la mano los busca y sigue su posición.
// Con prefers-reduced-motion no viaja ni golpea: aparece quieta sobre el objetivo y cambia con un fundido suave.
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import manoIndice from '../assets/noto/mano_indice.svg'
import manoIndiceAbajo from '../assets/noto/mano_indice_abajo.svg'

/** Duración de un toque completo (acercarse, apretar, volver). Lento a propósito: nada de parpadeos rápidos. */
const MS_TOQUE = 1500
/** Tiempo que tarda la mano en llegar a un objetivo nuevo. */
const MS_VIAJE = 700

/** viewBox de los emoji (128 × 128). */
const VB = 128

/**
 * Las dos poses. punta: dónde está la punta del dedo en el dibujo (se apoya sobre el objetivo);
 * base: hacia dónde apunta el dedo sin girar (0 = arriba, 180 = abajo); giro: inclinación extra para que se vea natural.
 */
const POSES = {
  arriba: { src: manoIndice, punta: { x: 51.5, y: 6.5 }, base: 0, giro: -20 }, // llega desde abajo a la derecha
  abajo: { src: manoIndiceAbajo, punta: { x: 74.7, y: 122 }, base: 180, giro: 20 }, // llega desde arriba
} as const
type Pose = keyof typeof POSES

/** El dibujo solo, por si se quiere mostrar en otra parte (galería, tutorial). */
export function DibujoMano({ className = '', pose = 'arriba' }: { className?: string; pose?: Pose }) {
  return <img src={POSES[pose].src} alt="" aria-hidden draggable={false} className={className} />
}

interface Punto {
  x: number
  y: number
}

/** Busca el elemento marcado y devuelve el punto donde debe apoyarse el dedo: el centro del botón o de la carta. */
function puntoDe(nombre: string): Punto | null {
  const el = document.querySelector<HTMLElement>(`[data-guia="${nombre}"]`)
  if (!el) return null
  const r = el.getBoundingClientRect()
  if (r.width === 0 && r.height === 0) return null
  return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.5 }
}

/** Por defecto la mano llega desde abajo; si no cabe debajo del objetivo, llega desde arriba apuntando hacia abajo. */
function elegirPose(p: Punto, lado: number): Pose {
  if (typeof window === 'undefined') return 'arriba'
  return p.y + lado * 0.95 <= window.innerHeight ? 'arriba' : 'abajo'
}

export interface ManoGuiaProps {
  /** Nombres data-guia que la mano visita en orden; al terminar vuelve a empezar. */
  objetivos: string[]
  /** Mostrar u ocultar la mano (aparece y desaparece con un fundido). */
  visible: boolean
  /** Cuántos toques da en cada objetivo antes de pasar al siguiente. */
  toques?: number
  /** Si es false, recorre la lista una sola vez y se queda en el último objetivo. */
  repetir?: boolean
}

export function ManoGuia({ objetivos, visible, toques = 2, repetir = true }: ManoGuiaProps) {
  const reducir = useReducedMotion() ?? false
  const clave = objetivos.join('|')
  // El índice se guarda junto con la lista: si la lista cambia, se vuelve al primero
  const [paso, setPaso] = useState({ clave, i: 0 })
  const indice = paso.clave === clave ? paso.i : 0
  const [punto, setPunto] = useState<Punto | null>(null)
  const nombre = objetivos.length ? objetivos[indice % objetivos.length] : null

  // Avanza al siguiente objetivo tras sus toques (en reducido, una pausa equivalente)
  useEffect(() => {
    if (!visible || objetivos.length < 2) return
    if (!repetir && indice >= objetivos.length - 1) return
    const espera = MS_VIAJE + toques * MS_TOQUE + 200
    const t = setTimeout(() => setPaso({ clave, i: (indice + 1) % objetivos.length }), espera)
    return () => clearTimeout(t)
  }, [visible, indice, clave, toques, repetir, objetivos.length])

  // Sigue la posición del objetivo cada cuadro: las cartas entran animadas y la pantalla puede girar
  const ultimo = useRef<Punto | null>(null)
  useEffect(() => {
    if (!visible || !nombre) return
    let id = 0
    const medir = () => {
      const p = puntoDe(nombre)
      const u = ultimo.current
      if (!p !== !u || (p && u && (Math.abs(p.x - u.x) > 0.5 || Math.abs(p.y - u.y) > 0.5))) {
        ultimo.current = p
        setPunto(p)
      }
      id = requestAnimationFrame(medir)
    }
    medir()
    return () => cancelAnimationFrame(id)
  }, [visible, nombre])

  const mostrar = visible && !!punto
  // Tamaño de la mano: grande en tablet, sin pasarse en el teléfono
  const lado = typeof window === 'undefined' ? 110 : Math.round(Math.min(132, Math.max(92, window.innerWidth * 0.1)))
  const pose = punto ? elegirPose(punto, lado) : 'arriba'
  const { punta, base, giro } = POSES[pose]
  const dx = (punta.x / VB) * lado
  const dy = (punta.y / VB) * lado
  // Dirección del dedo (de la muñeca a la punta) para acercar y alejar la mano en su propio eje
  const rad = ((base + giro) * Math.PI) / 180
  const dir = { x: Math.sin(rad), y: -Math.cos(rad) }
  const atras = { x: -dir.x * 18, y: -dir.y * 18 }

  return (
    <AnimatePresence>
      {mostrar && punto && (
        <motion.div
          key="mano"
          aria-hidden
          className="pointer-events-none fixed top-0 left-0 z-40"
          initial={{ opacity: 0, x: punto.x - (reducir ? 0 : dir.x * 90), y: punto.y - (reducir ? 0 : dir.y * 90) }}
          animate={{ opacity: 1, x: punto.x, y: punto.y }}
          exit={{ opacity: 0, transition: { duration: 0.3 } }}
          transition={reducir ? { duration: 0.4, x: { duration: 0 }, y: { duration: 0 } } : { type: 'spring', stiffness: 120, damping: 17, opacity: { duration: 0.3 } }}
        >
          {/* Onda en la punta del dedo: crece y se desvanece despacio con cada toque */}
          <Onda key={`onda-${nombre}`} reducir={reducir} />
          <motion.div
            key={`dedo-${nombre}-${pose}`}
            className="absolute"
            style={{ left: -dx, top: -dy, width: lado, height: lado, transformOrigin: `${(punta.x / VB) * 100}% ${(punta.y / VB) * 100}%`, rotate: giro }}
            initial={false}
            animate={
              reducir
                ? { x: 0, y: 0, scale: 1 }
                : { x: [atras.x, atras.x, 0, 0, atras.x], y: [atras.y, atras.y, 0, 0, atras.y], scale: [1, 1, 0.93, 0.93, 1] }
            }
            transition={reducir ? { duration: 0 } : { duration: MS_TOQUE / 1000, times: [0, 0.3, 0.5, 0.62, 1], ease: 'easeInOut', repeat: Infinity, delay: MS_VIAJE / 1000 }}
          >
            {/* sombra suave igual a la de los ingredientes, para que la mano "flote" sobre la pantalla */}
            <DibujoMano pose={pose} className="size-full drop-shadow-[0_5px_3px_rgb(31_42_51/0.25)]" />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function Onda({ reducir }: { reducir: boolean }) {
  // Aro amarillo con contorno oscuro, como todo lo dibujado del juego: se ve sobre botones claros y oscuros
  const base = 'absolute -top-8 -left-8 size-16 rounded-full border-[5px] border-acento shadow-[0_0_0_3px_#3a2a2e,inset_0_0_0_3px_#3a2a2e]'
  if (reducir) return <span className={`${base} opacity-60`} />
  return (
    <motion.span
      className={base}
      initial={{ scale: 0.3, opacity: 0 }}
      animate={{ scale: [0.3, 0.3, 0.5, 1.5], opacity: [0, 0, 0.9, 0] }}
      transition={{ duration: MS_TOQUE / 1000, times: [0, 0.45, 0.52, 1], ease: 'easeOut', repeat: Infinity, delay: MS_VIAJE / 1000 }}
    />
  )
}
