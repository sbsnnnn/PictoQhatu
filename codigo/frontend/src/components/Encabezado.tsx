import { ArteSvg } from '../arte/Arte'
import { BotonAjustes } from './Ajustes'
import { IconoCheck } from './Iconos'

/** Cuántos pasos lleva el plato: cuatro puntos que se llenan con un ✓. */
export function Progreso({ hechos, total = 4 }: { hechos: number; total?: number }) {
  return (
    <ol className="flex items-center gap-1 sm:gap-2" aria-label={`${Math.min(hechos, total)} de ${total} pasos`}>
      {Array.from({ length: total }, (_, i) => {
        const listo = i < hechos
        return (
          <li
            key={i}
            className={`grid size-6 place-items-center rounded-full border-[3px] transition-colors duration-300 sm:size-9 ${listo ? 'border-exito bg-exito text-white' : 'border-borde/50 bg-superficie text-transparent'}`}
          >
            <IconoCheck className="size-4 sm:size-5" />
          </li>
        )
      })}
    </ol>
  )
}

export function Encabezado({ seat, fase, hechos, total = 4, titulo }: { titulo?: string; seat: 'cliente' | 'vendedor'; fase: number; hechos: number; total?: number }) {
  const pide = seat === 'cliente'
  // Sin género ("solo/sola"): "sin guía" (AYUDA sigue disponible)
  const etiqueta = pide ? 'Yo pido' : fase === 1 ? 'Yo junto' : fase === 3 ? 'Sin guía' : 'Yo cocino'
  return (
    <header className="relative z-20 flex shrink-0 items-center justify-between gap-2 px-3 pt-3 bajo:pt-2 sm:px-6">
      <div className="flex min-w-0 items-center gap-2.5 rounded-full border-4 border-borde/80 bg-superficie py-1 pr-3 pl-1 sm:pr-5 sm:pl-1.5 shadow-suave-sm">
        <span className="grid size-9 place-items-center rounded-full bg-primario-claro p-1 sm:size-12">
          <ArteSvg id={pide ? 'QUIERO' : 'PREPARAR'} className="size-full" />
        </span>
        <span className="whitespace-nowrap font-titulo text-base font-black sm:text-2xl">{titulo ?? etiqueta}</span>
      </div>
      <Progreso hechos={hechos} total={total} />
      <BotonAjustes conSalir />
    </header>
  )
}
