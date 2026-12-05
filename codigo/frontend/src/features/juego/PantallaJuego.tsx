import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArteSvg } from '../../arte/Arte'
import { destinoVuelo, duracionUltima, Mesa } from '../../arte/Mesa'
import { Personaje, type Animo } from '../../arte/Personaje'
import { BotonAyuda, BotonRepetir, BotonSiNo } from '../../components/Botones'
import { Confeti } from '../../components/Confeti'
import { Encabezado } from '../../components/Encabezado'
import { IconoAltavoz } from '../../components/Iconos'
import { ManoGuia } from '../../components/ManoGuia'
import { FrasePictos, ListaPictos } from '../../components/PictoMini'
import { Estrellas } from '../../components/Estrellas'
import { TarjetaOpcion, type EstadoCarta } from '../../components/TarjetaOpcion'
import { DURACION_VUELO, Vuelo } from '../../components/Vuelo'
import { fraseAcierto, fraseAyuda, fraseCarta, fraseConfirma, fraseError, fraseRecordar, fraseRonda, fraseSiNo, pedidoDeRonda, platoNombre } from '../../lib/dialogo'
import { useAjustes } from '../../lib/ajustes'
import { useHabla } from '../../lib/habla'
import { useInactividad, useToques } from '../../lib/inactividad'
import { PLATOS } from '../../lib/recetas'
import type { Hint, MensajeCliente, Option, Round } from '../../lib/protocol'
import { sonarAcierto, sonarCaida, sonarCasi, sonarLogro } from '../../lib/sonido'
import { decir, textoFrase } from '../../lib/tts'
import { useJuego, type Aviso } from './store'

/** ms desde que terminó la voz del prompt; 0 si se toca antes. */
const msDesde = (t: number | null) => (t === null ? 0 : Math.round(performance.now() - t))
const pausa = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** Todas las ayudas que valen en la ronda: las anteriores del paso (no se borran) y la nueva. */
const ayudasActivas = (r: Round | null): Hint[] => (r ? [...(r.pistas ?? []), ...(r.hint ? [r.hint] : [])] : [])
/** La carta señalada: mostrar (a4) gana a resaltar (a2). */
function cartaSenalada(ayudas: Hint[]): { id: string; tipo: 'mostrar' | 'resaltar' } | null {
  const m = ayudas.find((h) => h.kind === 'mostrar' && h.target) ?? ayudas.find((h) => h.kind === 'resaltar' && h.target)
  return m?.target ? { id: m.target, tipo: m.kind === 'mostrar' ? 'mostrar' : 'resaltar' } : null
}

const COLORES: Record<string, string> = { rojo: '#E2362A', verde: '#4BA03C', naranja: '#F7931E', amarillo: '#FFD93B', marrón: '#8B5A2B', blanco: '#FFFFFF' }

export function PantallaJuego({ enviar }: { enviar: (m: MensajeCliente) => void }) {
  const seat = useJuego((s) => s.seat) ?? 'cliente'
  const round = useJuego((s) => s.round)
  const phase = useJuego((s) => s.phase) ?? 1
  const avisoRonda = useJuego((s) => s.avisoRonda)
  const feedback = useJuego((s) => s.feedback)
  const confirm = useJuego((s) => s.confirm)
  const platoId = useJuego((s) => s.platoId)
  const canasta = useJuego((s) => s.canasta)
  const plato = useJuego((s) => s.plato)
  const modo = useJuego((s) => s.modo)
  const vista = useJuego((s) => s.vista)
  const entendiendo = round?.etapa === 'entender'
  const habla = useHabla()
  const reducir = useReducedMotion() ?? false

  const [banner, setBanner] = useState<Aviso | null>(null)
  /** El feedback cuya pieza ya terminó de volar a la mesa. */
  const [aterrizo, setAterrizo] = useState<object | null>(null)
  const finVoz = useRef<number | null>(null)
  const tocadoEn = useRef<object | null>(null)
  // Lectura de cartas: id de la carta que la voz nombra ahora, y picto pedido que se enciende en el globo al final
  const [leyendo, setLeyendo] = useState<string | null>(null)
  const [pedido, setPedido] = useState<string | null>(null)
  const turnoLeido = useRef('') // si el agente reenvía la misma ronda con una ayuda, no se vuelven a leer todas las cartas
  // La pregunta de cada turno: si la ronda vuelve con una ayuda, se repite la MISMA frase (antes "Te lo digo otra vez"
  // iba seguido de una frase distinta, elegida al azar)
  const preguntaTurno = useRef({ turno: '', texto: '' })

  // Para la mano guía: ¿la ronda llegó después de un error? ¿el jugador ya tocó algo en esta ronda?
  const toques = useToques()
  const toquesRef = useRef(toques)
  useEffect(() => {
    toquesRef.current = toques
  }, [toques])
  const huboError = useRef(false)
  /** El último toque fue un error: solo así (o al tocar AYUDA) tiene sentido decir "Te lo digo otra vez". */
  const ultimoFueError = useRef(false)
  const [guiaRonda, setGuiaRonda] = useState<{ round: object | null; trasError: boolean; toques: number }>({ round: null, trasError: false, toques: 0 })
  useEffect(() => {
    setGuiaRonda({ round, trasError: huboError.current, toques: toquesRef.current })
    huboError.current = false
  }, [round])

  // Cada ronda nueva: aviso (si hay) → pregunta → ayuda. El tiempo de respuesta se mide desde que termina de hablar.
  useEffect(() => {
    if (!round) return
    let vigente = true
    finVoz.current = null
    // La lectura se corta en cuanto el niño toca una carta: nunca se le hace esperar
    const sigue = () => vigente && tocadoEn.current !== round
    ;(async () => {
      if (avisoRonda) {
        setBanner(avisoRonda)
        if (avisoRonda.tipo === 'fase' || avisoRonda.tipo === 'rol') sonarLogro()
        await decir(avisoRonda.voz)
        await pausa(350)
        if (!vigente) return
        setBanner(null)
      }
      const s = useJuego.getState()
      const hechos = round.phase === 1 ? s.canasta.length : s.plato.length
      const turno = `${s.vista?.pedido ?? 0}-${round.etapa ?? round.phase}-${round.turn}`
      // Misma pregunta del turno = el jugador tocó AYUDA: se va directo a la ayuda nueva, sin repetir la pregunta
      const esAyuda = preguntaTurno.current.turno === turno
      const pregunta = esAyuda ? preguntaTurno.current.texto : round.etapa === 'entender'
        ? `Quiero ${round.prompt.slice(1).map((p) => p.label.toLowerCase()).join(', ')}. ¿Qué plato es?`
        : fraseRonda(round.prompt, round.phase, hechos, s.platoId, round.seat)
      preguntaTurno.current = { turno, texto: pregunta }
      const hint = round.hint
      // "Te lo digo otra vez" solo si ya lo había oído (tocó AYUDA o se equivocó); si no, se dice la pregunta y ya
      if (hint?.kind === 'repetir' && (esAyuda || ultimoFueError.current)) await decir(`Te lo digo otra vez. ${pregunta}`)
      else if (!esAyuda || hint?.kind === 'repetir') await decir(pregunta)
      if (!sigue()) return

      // 1) La voz recorre las cartas en orden de lectura; cada una se enciende mientras se dice su nombre
      const yaLeida = turnoLeido.current === turno && hint?.kind !== 'repetir'
      turnoLeido.current = turno
      if (useAjustes.getState().leerCartas && !yaLeida) {
        await pausa(250)
        for (const o of round.options.slice(0, 4)) {
          if (!sigue()) break
          setLeyendo(o.id)
          await Promise.all([decir(fraseCarta(o), { subtitulo: false }), pausa(700)]) // mínimo 0,7 s por carta: nada parpadea
          if (!sigue()) break
          setLeyendo(null)
          await pausa(220)
        }
        setLeyendo(null)
        if (!sigue()) return
      }

      // 2) Al final se enciende lo pedido (solo fase 2): en el globo, no en la carta, para no dar la respuesta
      const busca = esAyuda ? null : pedidoDeRonda(round.prompt, round.phase)
      if (busca) {
        setPedido(busca.picto)
        await decir(busca.frase)
        if (!sigue()) return
      }

      // 3) La ayuda va después. Las ayudas se suman: si ya había una pista de color o categoría, se recuerda
      //    junto con la ayuda nueva (antes la ayuda nueva la borraba)
      const pista = (round.pistas ?? []).find((h) => h.kind === 'atributo')?.attribute
      const recordar = pista ? fraseRecordar(pista) : ''
      if (hint && hint.kind !== 'repetir' && hint.kind !== 'atributo') await decir(`${recordar} ${fraseAyuda(hint, round.prompt, round.options, round.phase, s.platoId)}`.trim())
      else if (hint?.kind === 'atributo') await decir(hint.attribute ? fraseAyuda(hint, round.prompt, round.options, round.phase, s.platoId) : hint.speech)
      else if (recordar) await decir(recordar)
      if (vigente) finVoz.current = performance.now()
    })()
    return () => {
      vigente = false
      setLeyendo(null) // al cambiar de ronda no queda nada encendido de la anterior
      setPedido(null)
    }
  }, [round, avisoRonda])

  // Confirmación del plato (Modo A): la cocinera lo muestra y pregunta
  useEffect(() => {
    if (confirm && platoId) decir(fraseConfirma(platoId))
  }, [confirm, platoId])

  // Respuesta a cada toque: sonido, frase y una pausa corta antes de seguir
  useEffect(() => {
    if (!feedback) return
    let vigente = true
    const siguiente = useJuego.getState().cola[0]?.type
    const cierraMomento = feedback.ok && !!feedback.option_id && (siguiente === 'phase_change' || siguiente === 'confirm' || siguiente === 'game_over')
    let frase = ''
    if (feedback.option_id) ultimoFueError.current = !feedback.ok
    if (!feedback.option_id) frase = fraseSiNo()
    else if (feedback.ok) {
      sonarCaida()
      setTimeout(sonarAcierto, 140)
      // No se felicita en cada paso: a veces solo suena y se mueve; al cerrar un momento siempre
      if (cierraMomento || Math.random() < 0.5) frase = fraseAcierto()
    } else {
      sonarCasi()
      huboError.current = true
      frase = fraseError()
    }
    // Con movimiento se espera a que la pieza vuele y la acción termine en la mesa (cortar, mezclar, poner)
    let espera = feedback.ok ? (cierraMomento ? 1700 : 1150) : 1050
    if (feedback.ok && feedback.option_id && !reducir) {
      const s = useJuego.getState()
      // Fase 1 (pedir o juntar): las cosas van a la mesa de madera; fases 2 y 3: a la escena del plato
      const enMesa = s.round?.phase === 1
      const mesaPlato = enMesa ? null : s.platoId
      const piezas = enMesa ? s.canasta : s.plato
      espera = Math.max(espera, DURACION_VUELO + duracionUltima(mesaPlato, piezas, !enMesa && piezas.length >= 4) + (cierraMomento ? 600 : 250))
    }
    ;(async () => {
      await Promise.all([frase ? decir(frase) : Promise.resolve(), pausa(espera)])
      if (vigente) useJuego.getState().terminarFeedback()
    })()
    return () => {
      vigente = false
    }
    // reducir no reinicia un feedback ya en curso
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feedback])

  const tocar = (id: string) => {
    if (!round || feedback || banner || tocadoEn.current === round) return
    tocadoEn.current = round // un toque por ronda: evita dobles toques mientras llega el feedback
    setLeyendo(null)
    setPedido(null)
    enviar({ type: 'tap', option_id: id, ms: msDesde(finVoz.current) })
  }

  const responder = (v: 'SI' | 'NO') => {
    // La felicitación ("¡Buen pedido!") la dice el cartel de la cocina, que llega enseguida
    if (v === 'SI') sonarLogro()
    useJuego.setState({ confirm: null, round: null }) // la ronda del tramo A ya no vale
    enviar({ type: 'answer', value: v })
  }

  const estadoDe = (o: Option): EstadoCarta => {
    if (feedback?.option_id === o.id) return feedback.ok ? 'ok' : 'no'
    if (leyendo === o.id) return 'leyendo'
    const senal = cartaSenalada(ayudasActivas(round))
    if (senal?.id === o.id) return senal.tipo
    return 'normal'
  }

  // Quién habla: en "Yo cocino" la clienta pide y guía; en "Yo pido" el niño fue el cliente: Pica le enseña en la cocina
  const ia = seat === 'vendedor' && (modo === 'B' || vista) ? 'cliente' : 'cocinera'
  const animo: Animo = banner || (feedback?.ok ?? false) ? 'feliz' : feedback ? 'pensando' : 'neutral'
  // Fase 1 (pedir o juntar): lo elegido queda en la mesa de madera. Fases 2 y 3: la escena del plato
  const enMesa = phase === 1
  const juntando = enMesa && seat === 'vendedor' && !entendiendo
  // Al pedir, el niño elige libre: no hay botón AYUDA (en todo lo demás está siempre)
  const pidiendo = enMesa && seat === 'cliente'
  const hechos = enMesa ? canasta.length : plato.length
  const todas = enMesa ? canasta : plato
  const mesaPlato = enMesa ? null : platoId
  // Mientras la pieza vuela desde la carta, la mesa todavía no la muestra
  const destino = !entendiendo && !reducir && feedback?.ok && feedback.option_id && aterrizo !== feedback ? destinoVuelo(mesaPlato, todas) : null
  const piezas = destino ? todas.slice(0, -1) : todas
  const ultima = todas[todas.length - 1]
  const ayudas = !feedback ? ayudasActivas(round) : []
  const pistaAtributo = ayudas.find((h) => h.kind === 'atributo' && h.attribute)
  const pistaPedido = entendiendo ? ayudas.find((h) => h.kind === 'atributo')?.speech : null
  const pasosPlato = (platoId ? PLATOS[platoId]?.pasos.length : null) ?? 4
  const repetir = () => decir(habla.texto || textoFrase(round?.prompt ?? []))

  // Mano guía, en orden de prioridad:
  // 1) la ayuda resalta o muestra una carta → la mano la señala;
  // 2) ronda que llega tras un error y sin pista en una carta → la mano señala AYUDA hasta que toque algo;
  // 3) 7 s sin tocar nada después de la pregunta → la mano recorre las cartas (sin delatar la correcta) y termina en AYUDA.
  const enJuego = !!round && !feedback && !banner
  const libre = enJuego && !habla.activa
  const inactivo = useInactividad(libre, round)
  const cartas = round?.options.slice(0, 4) ?? []
  const senal = cartaSenalada(ayudas)
  const objetivoPista = senal && cartas.some((o) => o.id === senal.id) ? senal.id : null
  const tocoEnRonda = guiaRonda.round === round && toques !== guiaRonda.toques
  let mano: { objetivos: string[]; toques: number } | null = null
  if (enJuego && objetivoPista) mano = { objetivos: [`carta-${objetivoPista}`], toques: 2 }
  else if (libre && !pidiendo && guiaRonda.round === round && guiaRonda.trasError && !tocoEnRonda) mano = { objetivos: ['ayuda'], toques: 2 }
  else if (libre && inactivo) mano = { objetivos: [...cartas.map((o) => `carta-${o.id}`), ...(pidiendo ? [] : ['ayuda'])], toques: 1 }

  if (confirm && platoId) return <Confirmacion platoId={platoId} onRespuesta={responder} />

  return (
    <div className="fondo-cocina relative flex h-dvh flex-col overflow-hidden">
      <Encabezado seat={seat} fase={phase} titulo={entendiendo ? 'Leo el pedido' : undefined}
        hechos={entendiendo ? 0 : hechos} total={entendiendo ? 1 : juntando && round ? round.prompt.length : enMesa ? 4 : pasosPlato} />

      <main className="flex min-h-0 flex-1 flex-col gap-2 px-3 pt-2 pb-1 ancho:grid ancho:grid-cols-[minmax(12rem,min(21rem,23vw))_minmax(0,1fr)_minmax(14rem,min(27rem,27vw))] ancho:grid-rows-[minmax(0,1fr)] ancho:gap-5 sm:px-6 sm:pt-3">
        {/* Personaje y globo de diálogo */}
        <section aria-live="polite" className="flex shrink-0 items-end gap-2 ancho:flex-col ancho:items-stretch ancho:justify-center ancho:gap-3">
          <Personaje rol={ia} animo={animo} hablando={habla.activa} className="h-24 w-auto shrink-0 bajo:h-20 sm:h-36 ancho:mx-auto ancho:h-[min(22dvh,12rem)]" />
          <Globo className="min-w-0 flex-1">
            <p className="text-center text-[1.15rem] leading-snug font-bold sm:text-2xl bajo:text-base ancho:text-xl ancho:bajo:text-base">{habla.texto || textoFrase(round?.prompt ?? [])}</p>
            {round && !feedback && (
              <div className="mt-1.5 flex items-center justify-center gap-2 sm:mt-3">
                {entendiendo ? (
                  <div className="grid gap-1">
                    <FrasePictos pictos={round.prompt.slice(0, 3)} tamano="w-12" reducir={reducir} />
                    {round.prompt.length > 3 && <FrasePictos pictos={round.prompt.slice(3)} tamano="w-12" reducir={reducir} />}
                  </div>
                ) : juntando ? (
                  // La lista ocupa todo el globo (el botón grande de abajo ya repite la frase)
                  <ListaPictos pictos={round.prompt} hechos={canasta.map((p) => p.ing ?? '')} tamano="w-14 sm:w-[4.6rem] bajo:w-12 ancho:w-12 ancho:bajo:w-10" reducir={reducir} />
                ) : (
                  <>
                    <FrasePictos pictos={round.prompt} tamano="w-14 bajo:w-12 sm:w-20" resaltar={pedido} reducir={reducir} />
                    <button type="button" onClick={repetir} aria-label="Escuchar" className="grid size-16 shrink-0 place-items-center rounded-full border-[3px] border-borde bg-acento">
                      <IconoAltavoz className="size-5 sm:size-6" />
                    </button>
                  </>
                )}
              </div>
            )}
            {pistaAtributo && <ChipPista hint={pistaAtributo} />}
            {pistaPedido && <p className="mt-2 rounded-xl bg-acento-claro p-2 text-center font-bold">{pistaPedido}</p>}
          </Globo>
        </section>

        {/* Las cuatro cartas */}
        <div className="min-h-0 flex-1 [container-type:size] ancho:order-2">
          <ul className="mx-auto flex h-full max-w-[calc(var(--carta)*2+var(--hueco)+2px)] flex-wrap content-center justify-center gap-(--hueco) [--carta:min(15rem,calc((100cqw-var(--hueco))/2),calc((100cqh-var(--hueco))/2*0.9))] [--hueco:0.75rem] sm:[--hueco:1.25rem]">
            {round?.options.slice(0, 4).map((o) => (
              <li key={o.id} data-opcion={o.id} data-guia={`carta-${o.id}`} className="aspect-[220/244] w-(--carta)">
                <TarjetaOpcion opcion={o} estado={estadoDe(o)} reducir={reducir} atenuar={!!leyendo && leyendo !== o.id && !feedback} onTocar={() => tocar(o.id)} />
              </li>
            ))}
          </ul>
        </div>

        {/* La mesa donde se va armando el plato */}
        <section aria-label="Mesa" className="order-first flex shrink-0 flex-col items-center gap-1 rounded-tarjeta border-4 border-borde/60 bg-fondo2 px-3 pt-2 pb-1 ancho:order-3 ancho:min-h-0 ancho:justify-center ancho:self-center ancho:py-4">
          <Rotulo seat={seat} platoId={platoId} />
          <Mesa
            plato={mesaPlato}
            piezas={piezas}
            completo={!enMesa && piezas.length >= pasosPlato}
            reducir={reducir}
            className="h-[22dvh] max-h-[15rem] w-full bajo:h-[17dvh] ancho:h-auto ancho:max-h-[24rem]"
          />
        </section>
      </main>

      <footer className="shrink-0 px-3 pt-1 pb-3 bajo:pb-2 sm:px-6 sm:pb-5">
        <div className={`mx-auto grid max-w-2xl gap-3 ancho:flex ancho:max-w-none ancho:justify-center ancho:gap-8 ${pidiendo ? 'max-w-sm grid-cols-1' : 'grid-cols-[1.2fr_1fr]'}`}>
          {!pidiendo && <BotonAyuda onClick={() => enviar({ type: 'help' })} className="ancho:w-80" />}
          <BotonRepetir onClick={repetir} className="ancho:w-72" />
        </div>
      </footer>

      {destino && feedback?.option_id && (
        <Vuelo
          key={todas.length}
          opcionId={feedback.option_id}
          picto={ultima?.ing ?? ultima?.accion ?? 'MEZCLAR'}
          destino={destino}
          onAterriza={() => setAterrizo(feedback)}
        />
      )}

      <AnimatePresence>{banner && <Cartel aviso={banner} reducir={reducir} />}</AnimatePresence>
      <ManoGuia objetivos={mano?.objetivos ?? []} visible={!!mano} toques={mano?.toques ?? 2} />
    </div>
  )
}

/** Globo de diálogo: el pico apunta al personaje (a la izquierda en una columna, hacia arriba en pantalla ancha). */
function Globo({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`relative rounded-tarjeta border-4 border-borde bg-superficie px-3 py-2 shadow-suave sm:px-5 sm:py-3 ${className}`}>
      <span aria-hidden className="absolute -left-[13px] bottom-6 size-6 rotate-45 border-b-4 border-l-4 border-borde bg-superficie ancho:hidden" />
      <span aria-hidden className="absolute -top-[13px] left-1/2 hidden size-6 -translate-x-1/2 rotate-45 border-t-4 border-l-4 border-borde bg-superficie ancho:block" />
      {children}
    </div>
  )
}

function ChipPista({ hint }: { hint: Hint }) {
  const a = hint.attribute!
  return (
    <p className="mt-2 flex items-center justify-center gap-2 rounded-full border-[3px] border-borde bg-acento-claro px-3 py-1 text-lg font-bold">
      {a.name === 'color' && <span aria-hidden className="size-6 rounded-full border-[3px] border-borde" style={{ background: COLORES[a.value] ?? '#ccc' }} />}
      <span>Pista:</span>
      <span className="uppercase">{a.name === 'color' ? a.value : a.value}</span>
    </p>
  )
}

function Rotulo({ seat, platoId }: { seat: 'cliente' | 'vendedor'; platoId: string | null }) {
  const texto = platoId ? `Pedido: ${platoNombre(platoId).replace(/^(el|la) /, '')}` : 'El plato'
  if (seat === 'cliente') {
    return (
      <h2 className="flex items-center gap-2 font-titulo text-xl font-black sm:text-2xl">
        <span className="text-primario">●</span> Mi mesa
      </h2>
    )
  }
  return (
    <h2 className="flex items-center gap-2 font-titulo text-xl font-black sm:text-2xl">
      {platoId && <ArteSvg id={platoId} className="size-9 sm:size-11" />}
      {/* Sin cortar el nombre ("arroz con p..."): si es largo, la letra baja un poco y puede ocupar dos líneas */}
      <span className={`max-w-[18rem] leading-tight text-balance ${texto.length > 18 ? 'text-lg sm:text-xl' : ''}`}>{texto}</span>
    </h2>
  )
}

/** Cartel de celebración o de cambio de momento: cubre la pantalla mientras se dice la frase. */
function Cartel({ aviso, reducir }: { aviso: Aviso; reducir: boolean }) {
  const celebra = aviso.tipo !== 'inicio'
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="fixed inset-0 z-30 grid place-items-center bg-texto/35 p-4 backdrop-blur-[3px]"
      role="status"
    >
      {celebra && <Confeti cantidad={34} />}
      <motion.div
        initial={reducir ? false : { scale: 0.6, y: 30, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={reducir ? undefined : { scale: 0.9, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 240, damping: 16 }}
        className="flex w-full max-w-xl flex-col items-center gap-3 rounded-tarjeta border-[5px] border-borde bg-superficie px-6 py-6 text-center shadow-suave"
      >
        {aviso.tipo === 'fase' ? (
          <Estrellas />
        ) : (
          // Se ve quien habla: la clienta cuando pide su plato, Pica cuando saluda o lleva a la cocina
          <Personaje rol={aviso.quien ?? 'cocinera'} animo="feliz" hablando className="h-32 sm:h-44" />
        )}
        <h2 className="font-titulo text-4xl leading-tight font-black text-primario sm:text-6xl">{aviso.titulo}</h2>
        <p className="text-xl font-bold text-suave sm:text-2xl">{aviso.voz}</p>
      </motion.div>
    </motion.div>
  )
}

/** Cierre del Modo A: la cocinera muestra el plato que dedujo y pregunta si es lo que el jugador quiere. */
function Confirmacion({ platoId, onRespuesta }: { platoId: string; onRespuesta: (v: 'SI' | 'NO') => void }) {
  const habla = useHabla()
  const canasta = useJuego((s) => s.canasta)
  const reducir = useReducedMotion() ?? false
  const pregunta = fraseConfirma(platoId)
  // Mano guía: cuando Pica termina de preguntar, señala SÍ y luego NO (las dos valen, para no inclinar la respuesta)
  const toques = useToques()
  const [listo, setListo] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setListo(true), 2500) // deja que empiece a hablar antes de decidir
    return () => clearTimeout(t)
  }, [])
  const inactivo = useInactividad(listo && !habla.activa)
  const verMano = listo && !habla.activa && (toques === 0 || inactivo)
  return (
    <div className="fondo-cocina relative flex h-dvh flex-col overflow-hidden">
      <Encabezado seat="cliente" fase={1} hechos={Math.max(4, canasta.length)} />
      <main className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 px-4 pt-2">
        <div className="flex w-full max-w-4xl flex-1 items-center justify-center gap-4 max-sm:flex-col">
          <Personaje rol="cocinera" animo="neutral" hablando={habla.activa} className="h-28 sm:h-48 lg:h-60" />
          <div className="relative flex w-full max-w-xl min-w-0 flex-1 flex-col items-center gap-2 rounded-tarjeta border-4 border-borde bg-superficie p-4 shadow-suave sm:gap-3 sm:p-6">
            <h2 className="text-center font-titulo text-3xl leading-tight font-black sm:text-5xl">{pregunta}</h2>
            <motion.div
              initial={reducir ? false : { scale: 0.3, rotate: -18, opacity: 0 }}
              animate={{ scale: 1, rotate: 0, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 170, damping: 11, delay: 0.2 }}
              className="grid aspect-square w-[min(48dvh,70%)] max-w-72 place-items-center rounded-full border-4 border-borde/70 bg-fondo2"
            >
              <ArteSvg id={platoId} className="w-[92%]" titulo={platoNombre(platoId)} />
            </motion.div>
            <ul className="flex items-center justify-center gap-1.5" aria-label="Tus ingredientes">
              {canasta.map((p, i) =>
                p.ing ? (
                  <li key={i} className="size-9 rounded-xl border-2 border-borde/50 bg-fondo p-0.5 sm:size-12">
                    <ArteSvg id={p.ing} className="size-full" />
                  </li>
                ) : null,
              )}
            </ul>
            <button type="button" onClick={() => decir(pregunta)} aria-label="Escuchar" className="grid size-16 place-items-center rounded-full border-[3px] border-borde bg-acento">
              <IconoAltavoz className="size-6" />
            </button>
          </div>
        </div>
      </main>
      <footer className="shrink-0 px-4 pt-2 pb-4 sm:pb-6">
        <div className="mx-auto flex max-w-2xl justify-center">
          <BotonSiNo onRespuesta={onRespuesta} />
        </div>
      </footer>
      <ManoGuia objetivos={['si', 'no']} visible={verMano} toques={2} />
    </div>
  )
}
