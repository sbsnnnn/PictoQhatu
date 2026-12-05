// Escenas de los platos: base (cuenco, plato, bandeja o tabla) + dónde cae cada ingrediente.
// El mismo dibujo sirve para el plato terminado (portada de cada pedido) y para la mesa animada.
import type { ReactNode } from 'react'
import { LINEA } from './ingredientes'
import { URL_NOTO } from './noto'

const sw = { stroke: LINEA, strokeWidth: 3, strokeLinejoin: 'round', strokeLinecap: 'round' } as const

export type Colocacion = { id: string; x: number; y: number; size: number; rot?: number; z?: number }
export type Escena = {
  /** Dibujo detrás de los ingredientes (borde de atrás del cuenco, plato...). */
  fondo: ReactNode
  /** Dibujo delante: tapa la parte baja de los ingredientes y los deja "dentro". */
  frente?: ReactNode
  /** Dónde va cada ingrediente (clave = id del ingrediente). */
  sitio: Record<string, Colocacion>
}

// ---------- Bases ----------
function Cuenco({ color, borde = '#fff' }: { color: string; borde?: string }) {
  return {
    fondo: (
      <g>
        <ellipse cx="110" cy="150" rx="70" ry="9" fill="#000" opacity="0.12" />
        <ellipse cx="110" cy="92" rx="80" ry="22" fill={borde} {...sw} />
        <ellipse cx="110" cy="94" rx="70" ry="16" fill="#E9F0F5" stroke={LINEA} strokeWidth="2" />
      </g>
    ),
    frente: (
      <g>
        <path d="M30 92c0 46 38 62 80 62s80-16 80-62c-18 18-46 22-80 22S48 110 30 92Z" fill={color} {...sw} />
        <path d="M44 112c14 22 40 32 66 32-8-4-12-10-14-20-18-2-36-4-52-12Z" fill="#000" opacity="0.1" />
        <path d="M44 100c14 6 30 9 46 10" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.5" />
      </g>
    ),
  }
}

function Plato({ color = '#4C9AD6' }: { color?: string }) {
  return {
    fondo: (
      <g>
        <ellipse cx="110" cy="146" rx="80" ry="9" fill="#000" opacity="0.12" />
        <ellipse cx="110" cy="112" rx="92" ry="30" fill="#fff" {...sw} />
        <ellipse cx="110" cy="112" rx="80" ry="24" fill="none" stroke={color} strokeWidth="5" />
        <ellipse cx="110" cy="114" rx="64" ry="18" fill="#F1F6FA" stroke="#CAD6E0" strokeWidth="2" />
      </g>
    ),
  }
}

function Bandeja() {
  return {
    fondo: (
      <g>
        <ellipse cx="110" cy="152" rx="84" ry="8" fill="#000" opacity="0.12" />
        <path d="M14 98 206 98 190 148H30Z" fill="#C98B4B" {...sw} />
        <path d="M22 106H198" stroke="#E3B16F" strokeWidth="5" strokeLinecap="round" />
        <path d="M28 130H192" stroke="#B3763A" strokeWidth="3" strokeLinecap="round" opacity="0.6" />
        <rect x="6" y="90" width="208" height="14" rx="7" fill="#E3B16F" {...sw} />
      </g>
    ),
  }
}

function Tabla() {
  return {
    fondo: (
      <g>
        <ellipse cx="110" cy="146" rx="84" ry="9" fill="#000" opacity="0.12" />
        <ellipse cx="110" cy="122" rx="94" ry="26" fill="#D9A15B" {...sw} />
        <ellipse cx="110" cy="119" rx="84" ry="21" fill="#E9BB7A" />
        <path d="M60 116c20-4 48-4 70 0M84 126c16 2 36 2 54-1" stroke="#C98B4B" strokeWidth="2.6" fill="none" strokeLinecap="round" opacity="0.7" />
      </g>
    ),
  }
}

const CUENCO_FRUTAS = Cuenco({ color: '#33A9C2' })
const CUENCO_ENSALADA = Cuenco({ color: '#F4EAD0' })
const PLATO_ARROZ = Plato({ color: '#4C9AD6' })
const BANDEJA = Bandeja()
const TABLA = Tabla()

// ---------- Escenas ----------
export const ESCENAS: Record<string, Escena> = {
  ensalada_frutas: {
    ...CUENCO_FRUTAS,
    sitio: {
      manzana: { id: 'manzana', x: 74, y: 84, size: 62 },
      platano: { id: 'platano', x: 146, y: 82, size: 62 },
      naranja: { id: 'naranja', x: 110, y: 72, size: 64 },
    },
  },
  arroz_con_pollo: {
    ...PLATO_ARROZ,
    sitio: {
      arroz: { id: 'arroz', x: 82, y: 100, size: 76 },
      pollo: { id: 'pollo', x: 134, y: 92, size: 74 },
      zanahoria: { id: 'zanahoria', x: 150, y: 120, size: 52 },
    },
  },
  ensalada: {
    ...CUENCO_ENSALADA,
    sitio: {
      lechuga: { id: 'lechuga', x: 108, y: 72, size: 84 },
      tomate: { id: 'tomate', x: 70, y: 86, size: 54 },
      zanahoria: { id: 'zanahoria', x: 148, y: 86, size: 54 },
      palta: { id: 'palta', x: 110, y: 64, size: 50 },
    },
  },
  desayuno: {
    ...BANDEJA,
    sitio: {
      pan: { id: 'pan', x: 52, y: 100, size: 70 },
      queso: { id: 'queso', x: 98, y: 104, size: 58 },
      huevo: { id: 'huevo', x: 138, y: 100, size: 46 },
      leche: { id: 'leche', x: 176, y: 90, size: 58 },
    },
  },
  sandwich: {
    ...TABLA,
    sitio: {
      pan: { id: 'pan', x: 68, y: 104, size: 72 },
      pollo: { id: 'pollo', x: 146, y: 102, size: 68 },
      lechuga: { id: 'lechuga', x: 100, y: 80, size: 62 },
      tomate: { id: 'tomate', x: 152, y: 70, size: 50 },
    },
  },
}

/** Platos que al terminarse se muestran como el plato completo (imagen de Noto). */
export const PLATO_FINAL: Record<string, string> = { sandwich: 'plato_sandwich', ensalada: 'plato_ensalada' }

// ---------- Portadas de los platos (miniatura 120 × 120) ----------
/** Los ingredientes de la portada se pintan desde Arte.tsx para no crear una importación circular. */
export const PLATO_PORTADA: Record<string, ReactNode> = {}
export function registrarPortadas(dibujar: (id: string, x: number, y: number, size: number, rot: number, variante: 'entero' | 'corte') => ReactNode) {
  for (const [plato, esc] of Object.entries(ESCENAS)) {
    if (PLATO_FINAL[plato]) {
      PLATO_PORTADA[plato] = (
        <g>
          <ellipse cx="60" cy="108" rx="40" ry="5" fill="#000" opacity="0.13" />
          <image href={URL_NOTO[PLATO_FINAL[plato]]} x="4" y="2" width="112" height="112" />
        </g>
      )
      continue
    }
    const items = Object.values(esc.sitio).filter((s) => s.size > 0)
    PLATO_PORTADA[plato] = (
      <svg x="0" y="14" width="120" height="92.7" viewBox="0 0 220 170" overflow="visible" style={{ overflow: 'visible' }}>
        {esc.fondo}
        {items.map((s) => dibujar(s.id, s.x, s.y, s.size, s.rot ?? 0, plato === 'ensalada_frutas' ? 'corte' : 'entero'))}
        {esc.frente}
      </svg>
    )
  }
}
