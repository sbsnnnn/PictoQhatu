// Galería de ilustraciones (?galeria=1): para revisar todos los dibujos, personajes y platos en una sola pantalla.
import { useState } from 'react'
import { ArteSvg } from './Arte'
import { RECETAS, TROZOS_GALERIA } from './cocina/escenas'
import { Mesa } from './Mesa'
import { Personaje } from './Personaje'

const INGREDIENTES = ['pan', 'pollo', 'lechuga', 'tomate', 'zanahoria', 'palta', 'manzana', 'platano', 'naranja', 'huevo', 'leche', 'queso', 'arroz']
const CORTES = ['manzana', 'platano', 'naranja', 'lechuga', 'tomate', 'zanahoria', 'palta', 'pan', 'pollo', 'queso']
const ACCIONES = ['QUIERO', 'PONER', 'CORTAR', 'MEZCLAR', 'PREPARAR', 'SI', 'NO', 'AYUDA']
const PLATOS = ['ensalada_frutas', 'arroz_con_pollo', 'sandwich', 'ensalada', 'desayuno']

const COMPLETOS = RECETAS

export function Galeria() {
  return (
    <div className="fondo-cocina min-h-dvh space-y-6 p-4">
      <h1 className="text-3xl font-black">Galería PictoCocina</h1>
      <div className="flex flex-wrap gap-3">
        {INGREDIENTES.map((i) => (
          <ArteSvg key={i} id={i} className="size-28 rounded-2xl bg-superficie p-1" />
        ))}
      </div>
      <div className="flex flex-wrap gap-3">
        {CORTES.map((i) => (
          <ArteSvg key={i} id={i} variante="corte" className="size-28 rounded-2xl bg-superficie p-1" />
        ))}
        {ACCIONES.map((i) => (
          <ArteSvg key={i} id={i} className="size-28 rounded-2xl bg-superficie p-1" />
        ))}
        {PLATOS.map((i) => (
          <ArteSvg key={i} id={i} className="size-28 rounded-2xl bg-superficie p-1" />
        ))}
      </div>
      <div className="flex flex-wrap gap-3">
        {PLATOS.map((p) => (
          <Mesa key={p} plato={p} piezas={COMPLETOS[p]} completo reducir className="w-80 rounded-2xl bg-fondo2" />
        ))}
        <Mesa plato={null} piezas={[{ ing: 'pan', accion: null }, { ing: 'tomate', accion: null }, { ing: 'queso', accion: null }]} completo={false} reducir className="w-80 rounded-2xl bg-fondo2" />
      </div>
      <h2 className="text-2xl font-black">Trozos (después del cuchillo)</h2>
      <div className="flex flex-wrap gap-3">
        {TROZOS_GALERIA.map(([nombre, dibujo]) => (
          <figure key={nombre} className="flex w-28 flex-col items-center rounded-2xl bg-superficie p-1 text-center text-xs">
            <svg viewBox="-16 -16 32 32" className="size-24">{dibujo}</svg>
            {nombre}
          </figure>
        ))}
      </div>
      <h2 className="text-2xl font-black">Cada plato paso a paso (toca para avanzar)</h2>
      <div className="flex flex-wrap gap-3">
        {PLATOS.map((p) => (
          <DemoMesa key={p} plato={p} />
        ))}
        <DemoMesa plato={null} />
      </div>
      <div className="flex flex-wrap gap-3">
        {(['neutral', 'feliz', 'pensando'] as const).flatMap((a) =>
          (['cocinera', 'cliente'] as const).map((r) => <Personaje key={r + a} rol={r} animo={a} hablando={a === 'neutral'} className="h-56 rounded-2xl bg-superficie" />),
        )}
      </div>
    </div>
  )
}

/** Arma el plato pieza por pieza con movimiento, para ver cada acción (cortar, poner, mezclar). */
function DemoMesa({ plato }: { plato: string | null }) {
  const piezas = plato ? COMPLETOS[plato] : [{ ing: 'pan', accion: null }, { ing: 'tomate', accion: null }, { ing: 'queso', accion: null }, { ing: 'leche', accion: null }]
  const [n, setN] = useState(0)
  const siguiente = () => setN((v) => (v >= piezas.length ? 0 : v + 1))
  const ultima = piezas[n - 1]
  return (
    <button type="button" data-demo={plato ?? 'pedido'} onClick={siguiente} className="flex w-80 flex-col items-center rounded-2xl bg-fondo2 p-1">
      <Mesa plato={plato} piezas={piezas.slice(0, n)} completo={!!plato && n >= piezas.length} reducir={false} className="w-full" />
      <span className="font-bold">{n === 0 ? `${plato ?? 'mesa del pedido'}: toca para empezar` : `${ultima?.accion ?? 'pedido'} ${ultima?.ing ?? ''}`}</span>
    </button>
  )
}
