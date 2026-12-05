// Cómo vuela de la carta a la mesa lo que se PONE.
// Regla del juego: el texto manda. "PONER X" nunca usa el cuchillo: X llega ya listo para servir
// (rebanadas de pan de molde, trozos de pollo, rodajas de tomate, daditos de zanahoria, el huevo frito
// en su sartén, la jarrita de leche) y se pone en su lugar. "CORTAR X" vuela entero y el cuchillo lo
// corta en la mesa. "MEZCLAR" trae la cuchara.
// Lienzo de 120 × 120, el mismo de ArteSvg. Las escenas usan DISPOSICION para que, al aterrizar,
// cada trozo siga exactamente donde estaba en el vuelo.
import type { ReactNode } from 'react'
import sarten from '../../assets/noto/sarten.svg'
import * as T from './piezas'

interface Lugar {
  x: number
  y: number
  rot: number
  k: number
}

const dados = (): Lugar[] =>
  Array.from({ length: 12 }, (_, i) => {
    const fila = i < 5 ? 0 : i < 9 ? 1 : 2
    const enFila = i < 5 ? i : i < 9 ? i - 5 : i - 9
    const cuantos = [5, 4, 3][fila]
    return { x: 60 + (enFila - (cuantos - 1) / 2) * 15, y: 78 - fila * 13, rot: ((i * 37) % 50) - 25, k: 2.4 }
  })

/** Dónde está cada trozo dentro del lienzo de 120 al volar. */
export const DISPOSICION: Record<string, Lugar[]> = {
  // Pan de molde: viene rebanado. Dos rebanadas, una al lado de la otra
  rebanadas_pan: [
    { x: 44, y: 60, rot: -6, k: 2.3 },
    { x: 76, y: 62, rot: 6, k: 2.3 },
  ],
  // Orden: izquierda, derecha, centro (el mismo de la pila del sándwich)
  trozos_pollo: [
    { x: 40, y: 66, rot: -8, k: 2.1 },
    { x: 80, y: 66, rot: 8, k: 2.1 },
    { x: 60, y: 46, rot: 0, k: 2.1 },
  ],
  rodajas_tomate: [
    { x: 40, y: 68, rot: -6, k: 2.3 },
    { x: 80, y: 68, rot: 6, k: 2.3 },
    { x: 60, y: 48, rot: 0, k: 2.3 },
  ],
  laminas_palta: [
    { x: 34, y: 66, rot: -22, k: 2 },
    { x: 51, y: 56, rot: -8, k: 2 },
    { x: 69, y: 56, rot: 8, k: 2 },
    { x: 86, y: 66, rot: 22, k: 2 },
  ],
  dados_zanahoria: dados(),
  laminas_queso: [
    { x: 44, y: 60, rot: -8, k: 2.3 },
    { x: 76, y: 60, rot: 8, k: 2.3 },
  ],
}

const DIBUJO: Record<string, ReactNode> = {
  rebanadas_pan: T.RebanadaPan,
  trozos_pollo: T.TrozoPollo,
  rodajas_tomate: T.RodajaTomate,
  laminas_palta: T.LaminaPalta,
  dados_zanahoria: T.DadoZanahoria,
  laminas_queso: T.LaminaQueso,
}

const sombra = <ellipse cx="60" cy="104" rx="34" ry="5" fill="#000" opacity="0.13" />

/** Sartén Noto (sin el huevo) y huevo frito encima: en el lienzo de 120. */
export const SARTEN = { x: 4, y: 4, size: 112 }
/** Dónde está el huevo dentro de la sartén, en el lienzo de 120. */
export const HUEVO_EN_SARTEN = { x: 4 + (58 * 112) / 128, y: 4 + (46 * 112) / 128, k: 112 / 128 / 0.42 } // el huevo de Noto mide 60 de 128; HuevoFrito, 0,42 × 60

export const FORMAS: Record<string, ReactNode> = {
  ...Object.fromEntries(
    Object.entries(DISPOSICION).map(([id, lugares]) => [
      id,
      <g key={id}>
        {sombra}
        {lugares.map((l, i) => (
          <g key={i} transform={`translate(${l.x} ${l.y}) rotate(${l.rot}) scale(${l.k})`}>
            {DIBUJO[id]}
          </g>
        ))}
      </g>,
    ]),
  ),
  sarten_huevo: (
    <g>
      {sombra}
      <image href={sarten} x={SARTEN.x} y={SARTEN.y} width={SARTEN.size} height={SARTEN.size} />
      <g transform={`translate(${HUEVO_EN_SARTEN.x} ${HUEVO_EN_SARTEN.y}) scale(${HUEVO_EN_SARTEN.k})`}>{T.HuevoFrito}</g>
    </g>
  ),
  jarra_leche: (
    <g>
      {sombra}
      <g transform="translate(60 60) scale(3.5)">{T.Jarra}</g>
    </g>
  ),
}

export { sarten as URL_SARTEN }

/** Destino de un vuelo (unidades de la mesa): centro y lado del lienzo de 120 al aterrizar. */
interface Destino {
  x: number
  y: number
  size: number
}

/** Pasa un punto del lienzo de 120 al lugar de la mesa donde aterrizó la forma. */
export const enMesa = (d: Destino, x: number, y: number) => ({ x: d.x + ((x - 60) * d.size) / 120, y: d.y + ((y - 60) * d.size) / 120 })

/** Cada trozo de la forma, ya en la mesa: posición, giro y escala con que terminó el vuelo. */
export const trozosAterrizados = (forma: string, d: Destino) =>
  DISPOSICION[forma].map((l) => ({ ...enMesa(d, l.x, l.y), rot: l.rot, k: (l.k * d.size) / 120 }))
