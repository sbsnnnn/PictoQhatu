// Una de las (hasta) cuatro cartas de elección. Dibujo grande, palabra clara y un solo gesto: tocar.
import { motion } from 'motion/react'
import { useState } from 'react'
import { ArteSvg, tieneArte } from '../arte/Arte'
import type { Option } from '../lib/protocol'
import { IconoAltavoz, IconoAyuda, IconoCheck, IconoCruz } from './Iconos'

/** leyendo: la voz está diciendo el nombre de esta carta ahora mismo. */
export type EstadoCarta = 'normal' | 'leyendo' | 'resaltar' | 'mostrar' | 'ok' | 'no'

const ACCIONES = ['PONER', 'CORTAR', 'MEZCLAR', 'PREPARAR']

function ChipCAA({ src }: { src: string }) {
  const [rota, setRota] = useState(false)
  if (rota) return null
  return (
    <span aria-hidden className="absolute top-2 left-2 grid size-[22%] max-w-12 place-items-center rounded-xl border-2 border-borde/40 bg-superficie p-0.5">
      <img src={src} alt="" draggable={false} onError={() => setRota(true)} className="size-full object-contain" />
    </span>
  )
}

/**
 * atenuar: mientras la voz nombra otra carta, esta baja un poco para que la nombrada destaque.
 * Nunca se apaga del todo: el niño puede tocar cualquier carta en cualquier momento.
 */
export function TarjetaOpcion({ opcion, estado, reducir, atenuar = false, onTocar }: { opcion: Option; estado: EstadoCarta; reducir: boolean; atenuar?: boolean; onTocar: () => void }) {
  const accion = opcion.pictos.find((p) => ACCIONES.includes(p.id))
  const ingrediente = opcion.pictos.find((p) => !ACCIONES.includes(p.id))
  const principal = ingrediente ?? accion ?? opcion.pictos[0]
  // Tarjeta de paso (CORTAR + MANZANA): el ingrediente cortado se ve en grande y la acción en una insignia
  const corte = accion?.id === 'CORTAR' && !!ingrediente

  const marco = {
    normal: 'border-borde/80 bg-superficie',
    leyendo: 'border-primario bg-primario-claro ring-8 ring-primario/30 z-10',
    resaltar: 'border-borde bg-acento-claro brilla',
    mostrar: 'border-exito bg-exito-claro ring-8 ring-exito/30',
    ok: 'border-exito bg-exito-claro',
    no: 'border-casi border-dashed bg-casi-claro sacude',
  }[estado]
  const extra = { normal: '', leyendo: '', resaltar: ', mira aquí', mostrar: ', esta es', ok: ', bien', no: ', otra vez' }[estado]

  return (
    <motion.button
      type="button"
      onClick={onTocar}
      aria-label={`${opcion.label}${extra}`}
      initial={reducir ? { opacity: 0 } : { opacity: 0, scale: 0.85, y: 14 }}
      animate={animar(estado, reducir, atenuar)}
      transition={transicion(estado)}
      whileTap={reducir ? undefined : { scale: 0.95 }}
      className={`@container relative flex size-full flex-col items-center justify-between gap-1 rounded-tarjeta border-[5px] p-2 shadow-suave select-none sm:p-3 active:translate-y-1 active:shadow-none ${marco}`}
    >
      {principal && principal.id !== '?' && ingrediente && !accion && principal.img && estado === 'normal' && <ChipCAA src={principal.img} />}
      <span data-arte className={`flex min-h-0 w-full flex-1 items-center justify-center ${atenuar ? 'opacity-60' : ''}`}>
        {tieneArte(principal.id) ? (
          <ArteSvg id={principal.id} variante={corte ? 'corte' : 'entero'} className="max-h-full w-[88%] max-w-full" />
        ) : (
          <img src={principal.img} alt="" draggable={false} className="max-h-full w-[88%] object-contain" />
        )}
      </span>
      {accion && ingrediente && (
        <span aria-hidden className="absolute top-2 right-2 grid size-[26%] max-w-14 place-items-center rounded-full border-[3px] border-borde bg-primario-claro p-1">
          <ArteSvg id={accion.id} className="size-full" />
        </span>
      )}
      <span className="w-full px-1 text-center text-[clamp(24px,9.5cqw,1.9rem)] leading-[1.05] font-bold uppercase">{opcion.label}</span>
      <Insignia estado={estado} />
    </motion.button>
  )
}

/**
 * Movimiento de cada estado, estilo cartoon: la carta nombrada da un saltito suave, se agranda y se
 * inclina un poco (como si dijera "¡yo!"), y vuelve a quedarse quieta. Un solo gesto por carta, sin parpadeos.
 * Con "reducir movimiento" no hay escala, salto ni giro: solo cambian el color, el borde y la opacidad.
 */
function animar(estado: EstadoCarta, reducir: boolean, atenuar: boolean) {
  const opacity = 1
  if (reducir) return { opacity, scale: 1, y: 0, rotate: 0 }
  if (estado === 'leyendo') return { opacity, scale: 1.07, y: [0, -14, -6], rotate: [0, -3, 2, 0] }
  if (estado === 'ok') return { opacity, scale: [1, 1.06, 1], y: 0, rotate: 0 }
  return { opacity, scale: atenuar ? 0.97 : 1, y: 0, rotate: 0 }
}

function transicion(estado: EstadoCarta) {
  if (estado === 'leyendo')
    return { scale: { type: 'spring', stiffness: 260, damping: 14 }, y: { duration: 0.45, ease: 'easeOut' }, rotate: { duration: 0.55, ease: 'easeInOut' }, opacity: { duration: 0.2 } } as const
  if (estado === 'ok') return { duration: 0.3, type: 'tween' } as const
  return { type: 'spring', stiffness: 320, damping: 20, opacity: { duration: 0.25 } } as const
}

/** Cada estado lleva ícono además de color: nunca se depende solo del color. */
function Insignia({ estado }: { estado: EstadoCarta }) {
  const base = 'absolute -top-4 right-2 flex items-center gap-1 rounded-full border-4 border-borde px-3 py-1 font-titulo text-lg font-black'
  switch (estado) {
    case 'leyendo':
      return (
        <span className={`${base} bg-primario text-white`} aria-hidden>
          <IconoAltavoz className="size-6" />
        </span>
      )
    case 'resaltar':
      return (
        <span className={`${base} bg-acento text-texto`} aria-hidden>
          <IconoAyuda className="size-6" /> MIRA
        </span>
      )
    case 'mostrar':
      return (
        <span className={`${base} bg-exito text-white`} aria-hidden>
          <IconoCheck className="size-6" /> ESTA ES
        </span>
      )
    case 'ok':
      return (
        <span className="absolute -top-4 right-2 grid size-14 place-items-center rounded-full border-4 border-borde bg-exito text-white" aria-hidden>
          <IconoCheck className="size-8" />
        </span>
      )
    case 'no':
      return (
        <span className="absolute -top-4 right-2 grid size-12 place-items-center rounded-full border-4 border-borde bg-casi text-white" aria-hidden>
          <IconoCruz className="size-7" />
        </span>
      )
    default:
      return null
  }
}
