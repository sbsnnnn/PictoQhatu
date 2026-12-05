// Ilustraciones de los ingredientes y platos: Noto Emoji (Google, licencia Apache 2.0), en src/assets/noto.
// Cada archivo trae sus propios degradados, por eso se cargan como imagen y no se mezclan en la página.
import type { ReactNode } from 'react'
import canasta from '../assets/noto/canasta.svg'
import palta from '../assets/noto/palta.svg'
import arroz from '../assets/noto/arroz.svg'
import huevo from '../assets/noto/huevo.svg'
import lechuga from '../assets/noto/lechuga.svg'
import leche from '../assets/noto/leche.svg'
import manzana from '../assets/noto/manzana.svg'
import naranja from '../assets/noto/naranja.svg'
import pan from '../assets/noto/pan.svg'
import platoEnsalada from '../assets/noto/plato_ensalada.svg'
import platoPaella from '../assets/noto/plato_paella.svg'
import platoSandwich from '../assets/noto/plato_sandwich.svg'
import platano from '../assets/noto/platano.svg'
import pollo from '../assets/noto/pollo.svg'
import queso from '../assets/noto/queso.svg'
import tomate from '../assets/noto/tomate.svg'
import zanahoria from '../assets/noto/zanahoria.svg'

export const URL_NOTO: Record<string, string> = { pan, pollo, lechuga, tomate, zanahoria, palta, manzana, platano, naranja, huevo, leche, queso, arroz, canasta, plato_sandwich: platoSandwich, plato_ensalada: platoEnsalada, plato_paella: platoPaella }

const sombra = <ellipse cx="60" cy="108" rx="34" ry="5" fill="#000" opacity="0.13" />

/** Un ingrediente entero en el lienzo de 120 × 120, con su sombra. */
export const Entero = (id: string): ReactNode => (
  <g>
    {sombra}
    <image href={URL_NOTO[id]} x="4" y="2" width="112" height="112" />
  </g>
)

/** Cortado: la misma imagen en rebanadas separadas y un poco giradas, como después del cuchillo. */
export const Cortado = (id: string, n = 3): ReactNode => {
  const ancho = 112 / n
  return (
    <g>
      {sombra}
      {Array.from({ length: n }, (_, i) => {
        const medio = (n - 1) / 2
        const dx = (i - medio) * 6
        const rot = (i - medio) * 4
        return (
          <g key={i} transform={`translate(${dx} ${Math.abs(i - medio) * 2}) rotate(${rot} ${4 + ancho * (i + 0.5)} 90)`}>
            <svg x={4 + ancho * i} y="2" width={ancho} height="112" viewBox={`${(ancho * i * 128) / 112} 0 ${(ancho * 128) / 112} 128`} overflow="hidden">
              <image href={URL_NOTO[id]} x="0" y="0" width="128" height="128" />
            </svg>
          </g>
        )
      })}
    </g>
  )
}
