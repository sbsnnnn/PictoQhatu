// Un pictograma pequeño con su palabra: se usa en el globo de diálogo del personaje.
import { motion } from 'motion/react'
import { Fragment } from 'react'
import { ArteSvg, tieneArte } from '../arte/Arte'
import { IconoCheck } from './Iconos'
import type { Picto } from '../lib/protocol'

export function PictoMini({ picto, className = '', chico = false }: { picto: Picto; className?: string; chico?: boolean }) {
  if (picto.id === '?') {
    return (
      <div role="img" aria-label="casilla vacía" className={`grid aspect-square place-items-center rounded-2xl border-4 border-dashed border-borde/70 bg-superficie font-titulo text-3xl font-black text-suave ${className}`}>
        ?
      </div>
    )
  }
  return (
    <figure className={`flex min-w-0 flex-col items-center gap-0.5 ${className}`}>
      {tieneArte(picto.id) ? (
        <ArteSvg id={picto.id} className="aspect-square w-full" />
      ) : (
        picto.img && <img src={picto.img} alt="" draggable={false} className="aspect-square w-full object-contain" />
      )}
      <figcaption className={`text-center leading-none font-bold uppercase text-texto ${chico ? 'text-[0.68rem] sm:text-[0.8rem] bajo:text-[0.56rem] bajo:tracking-tight' : 'text-[0.8rem] break-words sm:text-[0.95rem]'}`}>{picto.label}</figcaption>
    </figure>
  )
}

/**
 * resaltar: id del picto que se pide en esta ronda. Al final de la lectura de cartas se enciende en el globo
 * (aro de color + dos latidos lentos) para recordar qué hay que buscar. Con "reducir movimiento", solo el aro.
 */
export function FrasePictos({ pictos, tamano = 'w-[4.5rem] sm:w-24', resaltar = null, reducir = false }: { pictos: Picto[]; tamano?: string; resaltar?: string | null; reducir?: boolean }) {
  return (
    <ol className="flex items-center justify-center gap-1.5 sm:gap-2.5" aria-label={pictos.map((p) => p.label).join(' ')}>
      {pictos.slice(0, 3).map((p, i) => (
        <Fragment key={`${p.id}-${i}`}>
          {i > 0 && (
            <li aria-hidden className="font-titulo text-2xl font-black text-suave">
              +
            </li>
          )}
          <li className={`${tamano} min-w-[4.6rem]`}>
            {resaltar === p.id ? (
              <motion.div
                initial={false}
                animate={reducir ? { scale: 1 } : { scale: [1, 1.12, 1, 1.12, 1] }}
                transition={{ duration: 2.4, ease: 'easeInOut' }}
                className="rounded-2xl bg-acento-claro p-1 ring-[5px] ring-acento"
              >
                <PictoMini picto={p} />
              </motion.div>
            ) : (
              <PictoMini picto={p} />
            )}
          </li>
        </Fragment>
      ))}
    </ol>
  )
}

/**
 * La lista de lo que lleva el plato, en el orden en que se junta (el que da la IA): cada cosa ya juntada queda
 * marcada con un ✓ y más clara, y la que toca ahora tiene un aro y late, así se ve de un vistazo qué buscar.
 */
export function ListaPictos({ pictos, hechos, tamano = 'w-14', reducir = false }: { pictos: Picto[]; hechos: string[]; tamano?: string; reducir?: boolean }) {
  const faltan = pictos.filter((p) => !hechos.includes(p.id)).map((p) => p.label)
  const siguiente = pictos.find((p) => !hechos.includes(p.id))?.id ?? null
  return (
    // Una fila de cuatro; en pantalla ancha y alta (columna angosta) dos filas de dos, para que se vean grandes
    <ol className="grid grid-cols-4 justify-items-center gap-x-1.5 gap-y-1.5 sm:gap-x-2 ancho:[@media(min-height:701px)]:grid-cols-2 ancho:[@media(min-height:701px)]:gap-x-4" aria-label={`Falta: ${faltan.join(', ')}`}>
      {pictos.map((p) => {
        const listo = hechos.includes(p.id)
        // Se junta en orden: lo que toca ahora lleva un aro y late; lo que viene después espera tranquilo
        const toca = p.id === siguiente
        return (
          <li key={p.id} className={`relative ${tamano}`}>
            <motion.div
              initial={false}
              animate={{ opacity: listo ? 0.45 : 1, scale: toca && !reducir ? [1, 1.1, 1, 1.1, 1] : 1 }}
              transition={{ duration: 2.2, ease: 'easeInOut' }}
              className={`rounded-2xl p-0.5 ${toca ? 'bg-acento-claro ring-4 ring-acento' : ''}`}
            >
              <PictoMini picto={p} chico />
            </motion.div>
            {listo && (
              <span aria-hidden className="absolute -top-1.5 -right-1.5 grid size-6 place-items-center rounded-full border-2 border-white bg-exito text-white sm:size-7">
                <IconoCheck className="size-4" />
              </span>
            )}
          </li>
        )
      })}
    </ol>
  )
}
