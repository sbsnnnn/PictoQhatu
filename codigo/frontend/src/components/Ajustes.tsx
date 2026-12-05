// Panel para el educador o el jugador: sonido, colores y volver al inicio. Un solo botón pequeño lo abre.
import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { useAjustes } from '../lib/ajustes'
import { nuevaPartida } from '../lib/socket'
import { silenciar } from '../lib/tts'
import { IconoAltavoz, IconoCasa, IconoCruz, IconoEngranaje, IconoSinSonido } from './Iconos'

const MUESTRAS = {
  menta: { nombre: 'Menta', fondo: '#F2FAF6', a: '#17756A', b: '#F5A524', detalle: 'Calma' },
  calida: { nombre: 'Cálida', fondo: '#FFF5E6', a: '#C2410C', b: '#FFC93C', detalle: 'Energía' },
} as const

export function BotonAjustes({ conSalir = false, className = '' }: { conSalir?: boolean; className?: string }) {
  const [abierto, setAbierto] = useState(false)
  const { tema, sonido, leerCartas, cambiarTema, alternarSonido, alternarLeerCartas } = useAjustes()
  const elegir = (t: 'menta' | 'calida') => {
    if (t !== tema) cambiarTema()
  }
  return (
    <div className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setAbierto((a) => !a)}
        aria-label="Ajustes"
        aria-expanded={abierto}
        className="grid size-16 place-items-center rounded-full border-4 border-borde/80 bg-superficie text-texto shadow-suave-sm active:translate-y-1 active:shadow-none"
      >
        {abierto ? <IconoCruz className="size-6" /> : <IconoEngranaje className="size-7" />}
      </button>
      <AnimatePresence>
        {abierto && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="absolute top-14 right-0 z-30 flex w-[17.5rem] flex-col gap-3 rounded-tarjeta border-4 border-borde bg-superficie p-4 shadow-suave"
          >
            <button
              type="button"
              onClick={() => {
                if (sonido) silenciar()
                alternarSonido()
              }}
              className="flex min-h-14 items-center gap-3 rounded-2xl border-4 border-borde/70 px-3 text-left text-lg font-bold"
            >
              {sonido ? <IconoAltavoz className="size-8 text-primario" /> : <IconoSinSonido className="size-8 text-suave" />}
              {sonido ? 'Sonido activado' : 'Sin sonido'}
            </button>
            <button
              type="button"
              onClick={alternarLeerCartas}
              aria-pressed={leerCartas}
              className={`flex min-h-14 items-center gap-3 rounded-2xl border-4 px-3 text-left text-lg leading-tight font-bold ${leerCartas ? 'border-primario bg-primario-claro' : 'border-borde/70'}`}
            >
              <span aria-hidden className="grid size-8 shrink-0 grid-cols-2 gap-0.5">
                {[0, 1, 2, 3].map((i) => (
                  <span key={i} className={`rounded-[4px] border-2 border-borde ${leerCartas && i === 0 ? 'bg-acento' : 'bg-superficie'}`} />
                ))}
              </span>
              {leerCartas ? 'Leer las cartas: sí' : 'Leer las cartas: no'}
            </button>
            <div role="group" aria-label="Colores" className="grid grid-cols-2 gap-2">
              {(Object.keys(MUESTRAS) as (keyof typeof MUESTRAS)[]).map((k) => {
                const m = MUESTRAS[k]
                const activo = tema === k
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => elegir(k)}
                    aria-pressed={activo}
                    className={`flex flex-col items-center gap-1.5 rounded-2xl border-4 p-2 text-base font-bold ${activo ? 'border-primario bg-primario-claro' : 'border-borde/40'}`}
                  >
                    <span className="flex h-9 w-full overflow-hidden rounded-xl border-2 border-borde/60" style={{ background: m.fondo }}>
                      <span className="w-1/2" style={{ background: m.a }} />
                      <span className="w-1/4" style={{ background: m.b }} />
                    </span>
                    {m.nombre}
                  </button>
                )
              })}
            </div>
            {conSalir && (
              <button
                type="button"
                onClick={nuevaPartida}
                className="flex min-h-14 items-center gap-3 rounded-2xl border-4 border-borde/70 px-3 text-left text-lg font-bold"
              >
                <IconoCasa className="size-8 text-primario" />
                Volver al inicio
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
