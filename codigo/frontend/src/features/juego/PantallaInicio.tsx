import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import { ArteSvg } from '../../arte/Arte'
import { Personaje } from '../../arte/Personaje'
import { BotonAjustes } from '../../components/Ajustes'
import { IconoAltavoz, IconoPlay } from '../../components/Iconos'
import { ManoGuia } from '../../components/ManoGuia'
import { useAjustes, type Modo } from '../../lib/ajustes'
import { fraseInicioPedido } from '../../lib/dialogo'
import { useInactividad, useToques } from '../../lib/inactividad'
import type { MensajeCliente } from '../../lib/protocol'
import { sonarClic } from '../../lib/sonido'
import { leerToken } from '../../lib/socket'
import { desbloquearVoz } from '../../lib/tts'
import { useJuego } from './store'

// Ingredientes que flotan alrededor: dan vida a la portada sin tapar los botones
const FLOTANTES = [
  { id: 'tomate', cls: 'left-[4%] top-[14%] size-16 sm:size-24', r: '-12deg', t: '5.5s' },
  { id: 'queso', cls: 'right-[5%] top-[12%] size-16 sm:size-24', r: '10deg', t: '6.5s' },
  { id: 'zanahoria', cls: 'left-[7%] top-[56%] size-14 sm:size-20 max-sm:hidden', r: '18deg', t: '7s' },
  { id: 'manzana', cls: 'right-[7%] top-[52%] size-14 sm:size-20 max-sm:hidden', r: '-8deg', t: '5s' },
  { id: 'pan', cls: 'left-[16%] bottom-[8%] size-14 sm:size-20 max-sm:hidden', r: '8deg', t: '6s' },
  { id: 'platano', cls: 'right-[15%] bottom-[9%] size-14 sm:size-20 max-sm:hidden', r: '-16deg', t: '7.5s' },
]

const MODOS: { id: Modo; titulo: string; detalle: string; arte: string }[] = [
  { id: 'A', titulo: 'Yo pido', detalle: 'Pido mi plato y aprendo a prepararlo', arte: 'QUIERO' },
  { id: 'B', titulo: 'Yo cocino', detalle: 'Junto los ingredientes y preparo el pedido', arte: 'PREPARAR' },
]

export function PantallaInicio({ enviar, onCooperativa }: { enviar: (m: MensajeCliente) => void; onCooperativa: () => void }) {
  const { modo, elegirModo } = useAjustes()
  const reducir = useReducedMotion() ?? false

  // Mano guía: al llegar muestra "elige un modo → toca JUGAR"; se esconde al primer toque y vuelve si pasan 7 s quietos
  const toques = useToques()
  const [listo, setListo] = useState(false)
  const [eligio, setEligio] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setListo(true), 1800) // espera a que terminen de entrar el título y Pica
    return () => clearTimeout(t)
  }, [])
  const inactivo = useInactividad(true)
  const verMano = (listo && toques === 0) || inactivo
  const objetivosMano = eligio ? ['jugar'] : [`modo-${modo}`, 'jugar']

  const jugar = () => {
    desbloquearVoz() // primer toque: los navegadores solo permiten la voz después de un gesto
    sonarClic()
    useJuego.getState().empezar(modo)
    // En los modos con pedido, la cocinera saluda antes de la primera pregunta; en "Yo cocino" saluda el cliente
    if (modo !== 'B') useJuego.setState({ aviso: { tipo: 'inicio', titulo: '¡Vamos a cocinar!', voz: fraseInicioPedido() } })
    // Sin nombre ni dibujo (no se piden datos del jugador); avatar fijo hasta el modo cooperativo
    enviar({ type: 'join', alias: '', avatar: 'manzana', seat_token: leerToken(), modo })
  }

  return (
    <div className="fondo-cocina relative flex h-dvh flex-col overflow-hidden">
      <div aria-hidden className="mantel absolute inset-0 opacity-70" />
      {FLOTANTES.map((f, i) => (
        <div key={f.id} aria-hidden className={`flota pointer-events-none absolute ${f.cls}`} style={{ ['--r' as string]: f.r, ['--t' as string]: f.t, animationDelay: `${i * 0.6}s` }}>
          <ArteSvg id={f.id} className="size-full drop-shadow-[0_4px_0_rgb(31_42_51/0.12)]" />
        </div>
      ))}

      <div className="absolute top-3 right-3 z-20 sm:top-5 sm:right-6">
        <BotonAjustes />
      </div>

      <main className="relative z-10 mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col items-center justify-center gap-3 px-4 py-4 bajo:gap-1.5 sm:gap-5">
        <motion.div
          initial={reducir ? false : { opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 200, damping: 16 }}
          className="flex items-center gap-3 max-sm:pr-12"
        >
          <ArteSvg id="PREPARAR" className="size-14 bajo:size-10 sm:size-20" />
          <h1 className="text-center text-[2.6rem] leading-none font-black tracking-tight text-primario bajo:text-4xl sm:text-7xl">
            Picto<span className="text-texto">Cocina</span>
          </h1>
        </motion.div>

        <div className="relative grid min-h-0 w-full flex-1 place-items-center">
          <motion.div
            initial={reducir ? false : { scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 160, damping: 14, delay: 0.1 }}
            className="grid aspect-square h-full max-h-[22rem] place-items-end overflow-hidden rounded-full border-[5px] border-borde/80 bg-primario-claro shadow-suave"
          >
            <Personaje rol="cocinera" animo="feliz" className="h-[92%] w-full" />
          </motion.div>
        </div>

        <div className="mx-auto grid w-full max-w-3xl grid-cols-3 gap-2 sm:gap-5">
          <div role="radiogroup" aria-label="Cómo quieres jugar en solitario" className="contents">
          {MODOS.map((m) => {
            const activo = modo === m.id
            return (
              <button
                key={m.id}
                type="button"
                role="radio"
                aria-checked={activo}
                data-guia={`modo-${m.id}`}
                onClick={() => {
                  setEligio(true)
                  sonarClic()
                  elegirModo(m.id)
                }}
                className={`flex min-h-24 flex-col items-center justify-center gap-1 rounded-tarjeta border-[5px] px-1 py-2 shadow-suave-sm active:translate-y-1 active:shadow-none sm:min-h-32 sm:gap-2 ${activo ? 'border-primario bg-superficie ring-4 ring-primario/25' : 'border-borde/40 bg-superficie/70'}`}
              >
                <ArteSvg id={m.arte} className="size-10 sm:size-16" />
                <span className="font-titulo text-lg leading-none font-black sm:text-2xl">{m.titulo}</span>
                <span className="text-sm leading-tight text-suave max-sm:hidden">{m.detalle}</span>
              </button>
            )
          })}
          </div>
          <button type="button" onClick={onCooperativa} className="flex min-h-24 flex-col items-center justify-center gap-1 rounded-tarjeta border-[5px] border-borde/40 bg-superficie/70 px-1 py-2 shadow-suave-sm sm:min-h-32 sm:gap-2">
            <ArteSvg id="SI" className="size-10 sm:size-16" />
            <span className="font-titulo text-lg leading-none font-black sm:text-2xl">Con un amigo</span>
          </button>
        </div>

        <button
          type="button"
          onClick={jugar}
          data-guia="jugar"
          className="late flex min-h-24 w-full max-w-md items-center justify-center gap-4 rounded-full border-4 border-borde bg-primario px-6 font-titulo text-5xl font-black text-white shadow-bloque active:translate-y-1.5 active:shadow-none bajo:min-h-[4.5rem] bajo:text-4xl sm:min-h-28 sm:text-6xl"
        >
          <span className="grid size-14 shrink-0 place-items-center rounded-full bg-acento text-texto sm:size-[4.5rem]" aria-hidden>
            <IconoPlay className="size-8 translate-x-0.5 sm:size-10" />
          </span>
          JUGAR
          <IconoAltavoz className="size-9 shrink-0 sm:size-11" />
        </button>
      </main>

      <footer className="px-3 pb-3 text-center text-sm text-suave">
        Pictogramas: Sergio Palao ? ARASAAC ? Gobierno de Aragón ? CC BY-NC-SA.
        Ilustraciones: Noto Emoji (Google) ? Apache 2.0.
      </footer>
      <ManoGuia objetivos={objetivosMano} visible={verMano} toques={2} />
    </div>
  )
}
