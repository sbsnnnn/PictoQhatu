// La mesa de armado: cada ingrediente que el jugador acierta llega a la mesa y se prepara de verdad
// (se corta, se pone, se mezcla). Las escenas de cada plato están en cocina/escenas.tsx.
// Es solo dibujo: lo que está en la mesa lo decide el servidor (el front nunca calcula aciertos).
import { motion } from 'motion/react'
import { useRef } from 'react'
import { ESCENAS_COCINA, ESCENA_GENERICA, MESA_PEDIDO, type EscenaCocina } from './cocina/escenas'
import { LINEA } from './ingredientes'

export interface Pieza {
  ing: string | null // null en MEZCLAR
  accion: string | null // PONER, CORTAR, MEZCLAR, o null (fase 1: ingrediente elegido)
}

/** Fase 1 (sin plato): la mesa del pedido. Con plato: la escena de ese plato. */
const escenaDe = (plato: string | null): EscenaCocina =>
  plato ? (Object.hasOwn(ESCENAS_COCINA, plato) ? ESCENAS_COCINA[plato] : ESCENA_GENERICA) : MESA_PEDIDO

/** Adónde vuela la última pieza aceptada, en unidades de la mesa (220 × 170). */
export function destinoVuelo(plato: string | null, piezas: Pieza[]) {
  return escenaDe(plato)?.destino(piezas) ?? null
}

/** Cuánto dura en la mesa la animación de la última pieza (ms). */
export function duracionUltima(plato: string | null, piezas: Pieza[], completo = false) {
  return escenaDe(plato)?.duracion(piezas, completo) ?? 700
}

function Destellos({ reducir, retraso = 0 }: { reducir: boolean; retraso?: number }) {
  const puntos = [
    [30, 40, 0],
    [190, 36, 0.3],
    [20, 100, 0.6],
    [202, 98, 0.15],
    [64, 14, 0.45],
    [158, 12, 0.75],
  ]
  return (
    <g>
      {puntos.map(([x, y, d], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <motion.path
            d="M0-12C2-4 4-2 12 0 4 2 2 4 0 12-2 4-4 2-12 0-4-2-2-4 0-12Z"
            fill="#FFD43B"
            stroke={LINEA}
            strokeWidth="1.8"
            initial={{ opacity: 0, scale: 0 }}
            animate={reducir ? { opacity: 1, scale: 1 } : { opacity: [0, 1, 0], scale: [0.2, 1.1, 0.2] }}
            transition={reducir ? {} : { duration: 1.6, repeat: Infinity, delay: retraso + (d as number), ease: 'easeInOut' }}
            style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
          />
        </g>
      ))}
    </g>
  )
}

/** quieta: el plato ya está listo (pantalla final): no se repite ninguna acción, solo brillan los destellos. */
export function Mesa({ plato, piezas, completo, reducir, quieta = false, className = '' }: { plato: string | null; piezas: Pieza[]; completo: boolean; reducir: boolean; quieta?: boolean; className?: string }) {
  const esc = escenaDe(plato)
  // Si el plato se completa mientras miramos, los destellos esperan a que termine la última animación
  const yaCompleto = useRef(completo)
  const retraso = completo && !yaCompleto.current && !reducir && !quieta && esc ? esc.duracion(piezas, true) / 1000 : 0
  return (
    <svg data-mesa viewBox="0 0 220 170" overflow="visible" style={{ overflow: 'visible' }} className={className} role="img" aria-label="La mesa donde se arma el plato" focusable="false">
      {esc && <esc.Dibujo piezas={piezas} reducir={reducir || quieta} completo={completo} />}
      {completo && <Destellos reducir={reducir} retraso={retraso} />}
    </svg>
  )
}
