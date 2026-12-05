// Punto único para dibujar cualquier pictograma del juego: ingrediente, corte, acción, control o plato.
import type { ReactNode } from 'react'
import { ACCIONES_ARTE } from './acciones'
import { ESCENAS_COCINA, RECETAS } from './cocina/escenas'
import { CORTES } from './cortes'
import { ARTE } from './ingredientes'
import { PLATO_PORTADA, registrarPortadas } from './platos'

export type Variante = 'entero' | 'corte'

export function contenido(id: string, variante: Variante = 'entero'): ReactNode | null {
  if (variante === 'corte' && CORTES[id]) return CORTES[id]
  return ARTE[id] ?? ACCIONES_ARTE[id] ?? PLATO_PORTADA[id] ?? null
}

export function tieneArte(id: string) {
  return contenido(id) !== null
}

/** Dibujo suelto: ocupa el ancho de su caja y conserva la proporción. */
export function ArteSvg({ id, variante = 'entero', className = '', titulo }: { id: string; variante?: Variante; className?: string; titulo?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} role={titulo ? 'img' : undefined} aria-label={titulo} aria-hidden={titulo ? undefined : true} focusable="false">
      {contenido(id, variante)}
    </svg>
  )
}

/** Dibujo dentro de otro SVG (la mesa): x, y y tamaño en unidades del lienzo mayor. */
export function ArteG({ id, variante = 'entero', x, y, size, rot = 0 }: { id: string; variante?: Variante; x: number; y: number; size: number; rot?: number }) {
  return (
    <svg x={x - size / 2} y={y - size / 2} width={size} height={size} viewBox="0 0 120 120" overflow="visible" style={{ overflow: 'visible' }}>
      <g transform={`rotate(${rot} 60 60)`}>{contenido(id, variante)}</g>
    </svg>
  )
}

// Las portadas de los platos usan los mismos dibujos de ingredientes
registrarPortadas((id, x, y, size, rot, variante) => <ArteG key={id} id={id} variante={variante} x={x} y={y} size={size} rot={rot} />)

// El arroz con pollo, el desayuno y el sándwich se muestran tal como quedan al terminar de cocinarlos en la mesa
// (arroz verde con pollo y daditos; tostadas con queso, huevo frito y leche; sándwich de pollo, lechuga y tomate),
// no con ingredientes crudos ni con otro sándwich distinto.
// El recorte (viewBox) deja solo el plato o la bandeja, para que se vea grande en la portada.
const RECORTE: Record<string, string> = { arroz_con_pollo: '14 66 192 96', desayuno: '4 52 212 106', sandwich: '12 50 196 102' }
for (const id of ['arroz_con_pollo', 'desayuno', 'sandwich']) {
  const Dibujo = ESCENAS_COCINA[id].Dibujo
  PLATO_PORTADA[id] = (
    <svg x="0" y="0" width="120" height="120" viewBox={RECORTE[id]} overflow="visible" style={{ overflow: 'visible' }}>
      <Dibujo piezas={RECETAS[id]} reducir completo />
    </svg>
  )
}
