import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import { ArteSvg } from '../../arte/Arte'
import { Mesa } from '../../arte/Mesa'
import { Personaje } from '../../arte/Personaje'
import { BotonAjustes } from '../../components/Ajustes'
import { Confeti } from '../../components/Confeti'
import { Estrellas } from '../../components/Estrellas'
import { IconoAltavoz, IconoRepetir } from '../../components/Iconos'
import { fraseFinal } from '../../lib/dialogo'
import { useHabla } from '../../lib/habla'
import { sonarFanfarria } from '../../lib/sonido'
import { PLATOS } from '../../lib/recetas'
import { nuevaPartida } from '../../lib/socket'
import { decir } from '../../lib/tts'
import { piezaDe, useJuego } from './store'

/** "1 ayuda", "2 ayudas". */
const cuenta = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`

/**
 * Final de la partida: el plato terminado entre los dos personajes, con confeti, estrellas y una frase de felicitación.
 * Con victory=false (30 turnos) el mismo lugar muestra la receta paso a paso, con cariño: nunca "perdiste".
 */
export function PantallaFinal() {
  const victory = useJuego((s) => s.victory)
  const summary = useJuego((s) => s.summary)
  const modo = useJuego((s) => s.modo)
  const jugadores = useJuego((s) => s.jugadores)
  const vista = useJuego((s) => s.vista)
  const plato = useJuego((s) => s.plato)
  const habla = useHabla()
  const reducir = useReducedMotion() ?? false
  const platoId = summary?.plato.id ?? 'sandwich'
  // Una sola frase por partida: se elige al azar una vez y no cambia aunque la pantalla se vuelva a dibujar
  // (antes se elegía en cada dibujo; como la voz redibuja la pantalla, empezaba otra frase encima de la anterior).
  const [frase] = useState(() => victory && jugadores ? "¡Prepararon los dos pedidos en equipo!" : fraseFinal(victory, platoId, modo))

  useEffect(() => {
    // Con temporizadores, para que el modo estricto de React (que monta dos veces en desarrollo) no los duplique
    const f = victory ? setTimeout(sonarFanfarria, 0) : undefined
    const t = setTimeout(() => void decir(frase), 500)
    return () => {
      clearTimeout(f)
      clearTimeout(t)
    }
    // Se dice una vez al entrar; ESCUCHAR la repite entera
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const completo = (PLATOS[platoId]?.pasos.length ?? 4)
  const piezas = vista && vista.seat !== vista.turno
    ? vista.piezas.map((o) => piezaDe(o))
    : plato
  const armado = victory && piezas.length >= completo

  return (
    <div className="fondo-cocina relative flex h-dvh flex-col overflow-hidden">
      {victory && <Confeti cantidad={60} repetir />}
      <div className="absolute top-3 right-3 z-20 sm:top-5 sm:right-6">
        <BotonAjustes />
      </div>

      <header className="relative z-10 flex flex-col items-center gap-1 px-4 pt-6 bajo:pt-3">
        <motion.h1
          initial={reducir ? false : { scale: 0.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 220, damping: 12 }}
          className="text-center font-titulo text-[clamp(2.6rem,8dvh,5.5rem)] leading-none font-black text-primario"
        >
          {victory ? (jugadores ? '¡LO LOGRARON!' : '¡LO LOGRASTE!') : '¡ASÍ SE HACE!'}
        </motion.h1>
        {victory && <Estrellas />}
      </header>

      <main className="relative z-10 flex min-h-0 flex-1 items-end justify-center gap-2 px-3 sm:gap-6 sm:px-6">
        <Personaje rol="cliente" animo="feliz" hablando={habla.activa} className="mb-2 h-[min(30dvh,14rem)] w-auto shrink-0 max-sm:hidden" />
        <div className="flex min-h-0 w-full max-w-2xl flex-1 flex-col items-center justify-end gap-3 pb-2">
          {victory ? (
            <div className="grid min-h-0 w-full flex-1 place-items-center rounded-full">
              {armado ? (
                <Mesa plato={platoId} piezas={piezas} completo reducir={reducir} quieta className="max-h-full w-full max-w-lg" />
              ) : (
                <motion.div initial={reducir ? false : { scale: 0.3, rotate: -15 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 150, damping: 10 }} className="grid aspect-square h-full max-h-80 place-items-center rounded-full border-4 border-borde/70 bg-fondo2">
                  <ArteSvg id={platoId} className="w-[92%]" titulo={summary?.plato.label} />
                </motion.div>
              )}
            </div>
          ) : (
            <ol className="grid w-full max-w-xl grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Así se prepara">
              {(summary?.solucion ?? []).map((o, i) => (
                <li key={o.id} className="flex flex-col items-center gap-1 rounded-tarjeta border-4 border-borde/70 bg-superficie p-2 shadow-suave-sm">
                  <span className="grid size-8 place-items-center rounded-full bg-primario font-titulo text-lg font-black text-white">{i + 1}</span>
                  <ArteSvg id={o.pictos[o.pictos.length - 1].id} variante={o.pictos[0].id === 'CORTAR' ? 'corte' : 'entero'} className="size-16 sm:size-20" />
                  <span className="text-center text-sm leading-tight font-bold uppercase">{o.label}</span>
                </li>
              ))}
            </ol>
          )}
          <p className="max-w-xl rounded-tarjeta border-4 border-borde bg-superficie px-4 py-2 text-center text-xl font-bold shadow-suave-sm sm:text-2xl">{frase}</p>
        </div>
        <Personaje rol="cocinera" animo="feliz" hablando={habla.activa} className="mb-2 h-[min(30dvh,14rem)] w-auto shrink-0 max-sm:hidden" />
      </main>

      <footer className="relative z-10 shrink-0 px-4 pt-2 pb-4 bajo:pb-2 sm:pb-6">
        <div className="mx-auto grid max-w-2xl grid-cols-2 gap-3 sm:gap-6">
          <button
            type="button"
            onClick={nuevaPartida}
            className="flex min-h-[4.5rem] items-center justify-center gap-3 rounded-full border-4 border-borde bg-primario px-4 whitespace-nowrap font-titulo text-2xl font-black text-white shadow-bloque active:translate-y-1.5 active:shadow-none sm:min-h-24 sm:text-4xl"
          >
            <IconoRepetir className="size-8 sm:size-10" />
            OTRA VEZ
          </button>
          <button
            type="button"
            onClick={() => decir(frase)}
            aria-label="Escuchar otra vez"
            className="flex min-h-[4.5rem] items-center justify-center gap-3 rounded-full border-4 border-borde bg-superficie px-4 whitespace-nowrap font-titulo text-2xl font-black shadow-bloque active:translate-y-1.5 active:shadow-none sm:min-h-24 sm:text-4xl"
          >
            <IconoAltavoz className="size-8 sm:size-10" />
            ESCUCHAR
          </button>
        </div>
        {jugadores ? (
          <ul className="mt-2 flex flex-wrap justify-center gap-x-5 text-center text-sm text-suave" aria-label="Resumen para el educador">
            {Object.entries(jugadores).map(([id, c]) => (
              <li key={id}>
                Jugador {id} · {cuenta(c.turnos, 'turno', 'turnos')} · {cuenta(c.ayudas, 'ayuda', 'ayudas')} · {cuenta(c.errores, 'error', 'errores')}
              </li>
            ))}
          </ul>
        ) : summary && (
          <p className="mt-2 text-center text-sm text-suave">
            Para el educador: {cuenta(summary.turnos, 'turno', 'turnos')} · {cuenta(summary.ayudas, 'ayuda', 'ayudas')} · {cuenta(summary.errores, 'error', 'errores')}
          </p>
        )}
      </footer>
    </div>
  )
}
