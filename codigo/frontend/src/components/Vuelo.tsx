// El ingrediente acertado sale volando de la carta y cae en la mesa (canasta, plato o cuenco).
// Si el paso es PONER, vuela ya listo para servir (forma); si es CORTAR, vuela entero y se corta en la mesa.
// Así el jugador ve de dónde viene cada pieza. Solo se usa sin "reducir movimiento".
import { motion } from 'motion/react'
import { useLayoutEffect, useState } from 'react'
import { ArteSvg } from '../arte/Arte'
import { FORMAS } from '../arte/cocina/formas'

/** Duración del vuelo en ms. La pantalla la suma a la pausa antes de la siguiente ronda. */
export const DURACION_VUELO = 850

interface Destino {
  x: number
  y: number
  size: number
  desvanece?: boolean
  /** Lo que se PONE vuela ya listo para servir (rebanadas, trozos, la sartén con el huevo...): ver formas.tsx. */
  forma?: string
}

interface Trayecto {
  izq: number
  arriba: number
  lado: number
  dx: number
  dy: number
  escala: number
}

/** Convierte un punto de la mesa (viewBox 220 × 170, centrado) a píxeles de la pantalla. */
function aPantalla(svg: SVGSVGElement, d: Destino) {
  const r = svg.getBoundingClientRect()
  const s = Math.min(r.width / 220, r.height / 170)
  const ox = r.left + (r.width - 220 * s) / 2
  const oy = r.top + (r.height - 170 * s) / 2
  return { x: ox + d.x * s, y: oy + d.y * s, lado: d.size * s }
}

export function Vuelo({ opcionId, picto, destino, onAterriza }: { opcionId: string; picto: string; destino: Destino; onAterriza: () => void }) {
  const [t, setT] = useState<Trayecto | null>(null)

  useLayoutEffect(() => {
    const dibujo = document.querySelector(`[data-opcion="${CSS.escape(opcionId)}"] [data-arte] > *`)
    const mesa = document.querySelector<SVGSVGElement>('svg[data-mesa]')
    if (!dibujo || !mesa) {
      onAterriza()
      return
    }
    const a = dibujo.getBoundingClientRect()
    const lado = Math.min(a.width, a.height)
    const cx = a.left + a.width / 2
    const cy = a.top + a.height / 2
    const b = aPantalla(mesa, destino)
    setT({ izq: cx - lado / 2, arriba: cy - lado / 2, lado, dx: b.x - cx, dy: b.y - cy, escala: b.lado / lado })
    // Se mide una sola vez, al despegar
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!t) return null

  // Arco de parábola: sube un poco y baja hacia la mesa. Se muestrea con aceleración suave al salir y al llegar.
  const n = 12
  const suave = (u: number) => (u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2)
  const us = Array.from({ length: n + 1 }, (_, i) => suave(i / n))
  const arco = Math.min(140, 50 + Math.abs(t.dx) * 0.25)
  const xs = us.map((u) => t.dx * u)
  const ys = us.map((u) => t.dy * u - 4 * arco * u * (1 - u))
  const escalas = us.map((u, i) => {
    const base = 1 + (t.escala - 1) * u
    // Al salir de la carta "salta" un poquito, como si se despegara
    return i === 1 || i === 2 ? base * 1.12 : base
  })
  if (destino.desvanece) escalas[n] = escalas[n] * 0.5
  const opacidades = us.map((_, i) => (destino.desvanece && i >= n - 2 ? (i === n ? 0 : 0.7) : 1))

  return (
    <motion.div
      aria-hidden
      className="pointer-events-none fixed z-20 drop-shadow-[0_8px_6px_rgba(31,42,51,0.25)]"
      style={{ left: t.izq, top: t.arriba, width: t.lado, height: t.lado }}
      initial={{ x: 0, y: 0, scale: 1, rotate: 0 }}
      animate={{ x: xs, y: ys, scale: escalas, rotate: us.map((u) => Math.sin(u * Math.PI) * -10), opacity: opacidades }}
      transition={{ duration: DURACION_VUELO / 1000, ease: 'linear' }}
      onAnimationComplete={onAterriza}
    >
      {destino.forma && FORMAS[destino.forma] ? (
        <svg viewBox="0 0 120 120" className="size-full" aria-hidden focusable="false" overflow="visible" style={{ overflow: 'visible' }}>
          {FORMAS[destino.forma]}
        </svg>
      ) : (
        <ArteSvg id={picto} className="size-full" />
      )}
    </motion.div>
  )
}
