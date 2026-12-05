import { ArteSvg } from '../arte/Arte'
import { IconoAltavoz, IconoAyuda, IconoRepetir } from './Iconos'

/** [AYUDA]: el jugador la pide cuando quiere; el agente decide cuál ayuda dar. */
export function BotonAyuda({ onClick, className = '' }: { onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-guia="ayuda"
      className={`flex min-h-[4.5rem] items-center justify-center gap-3 rounded-full border-4 border-borde bg-acento px-6 font-titulo text-3xl font-black text-texto shadow-bloque active:translate-y-1.5 active:shadow-none sm:min-h-24 ${className}`}
    >
      <IconoAyuda className="size-9 sm:size-11" />
      AYUDA
    </button>
  )
}

/** Volver a escuchar lo que dijo el personaje. */
export function BotonRepetir({ onClick, className = '' }: { onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Escuchar otra vez"
      className={`flex min-h-[4.5rem] items-center justify-center gap-3 rounded-full border-4 border-borde bg-superficie px-6 text-texto shadow-bloque active:translate-y-1.5 active:shadow-none sm:min-h-24 ${className}`}
    >
      <IconoAltavoz className="size-9 sm:size-11" />
      <IconoRepetir className="size-8 sm:size-10" />
    </button>
  )
}

/** [SÍ] verde con ✓ y [NO] en gris azulado con ✗: el NO nunca es rojo de alarma. */
export function BotonSiNo({ onRespuesta }: { onRespuesta: (v: 'SI' | 'NO') => void }) {
  const comun =
    'flex min-h-24 min-w-0 flex-1 items-center justify-center gap-3 rounded-full border-4 border-borde px-6 font-titulo text-4xl font-black text-white shadow-bloque active:translate-y-1.5 active:shadow-none lg:min-w-52 lg:flex-none'
  return (
    <div className="flex w-full gap-4 lg:w-auto lg:gap-8">
      <button type="button" data-guia="si" onClick={() => onRespuesta('SI')} className={`${comun} bg-exito`}>
        <ArteSvg id="SI" className="size-14 drop-shadow-[0_2px_0_rgb(0_0_0/0.25)]" />
        SÍ
      </button>
      <button type="button" data-guia="no" onClick={() => onRespuesta('NO')} className={`${comun} bg-[#5E6F85]`}>
        <ArteSvg id="NO" className="size-14 drop-shadow-[0_2px_0_rgb(0_0_0/0.25)]" />
        NO
      </button>
    </div>
  )
}
