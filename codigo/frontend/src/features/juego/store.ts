// Estado de la partida derivado solo de los mensajes del servidor. El front nunca calcula aciertos:
// solo dibuja lo que el servidor aceptó (la canasta, el plato) y decide cómo contarlo.
import { create } from 'zustand'
import type { Pieza } from '../../arte/Mesa'
import type { Modo } from '../../lib/ajustes'
import { fraseAprender, fraseConfirma, fraseFase2, fraseFase3, fraseFinal, fraseInicioCocina } from '../../lib/dialogo'
import type { CodigoSala, Contadores, Fase, MensajeServidor, Option, Picto, Round, Seat, Summary, VistaSala } from '../../lib/protocol'

type Feedback = Extract<MensajeServidor, { type: 'feedback' }>

/** Momento especial que se celebra con un cartel y una frase antes de seguir. */
export interface Aviso {
  tipo: 'inicio' | 'rol' | 'fase' | 'pedido'
  titulo: string
  voz: string
  /** Quién lo dice (se dibuja en el cartel); sin valor, Pica la cocinera. */
  quien?: 'cocinera' | 'cliente'
}

const ACCIONES = ['PONER', 'CORTAR', 'MEZCLAR', 'PREPARAR']

export interface EstadoJuego {
  lobby: CodigoSala | null
  vista: VistaSala | null
  pareja: Extract<MensajeServidor, { type: 'partner' }> | null
  jugadores: Record<'1' | '2', Contadores> | null
  pantalla: 'inicio' | 'juego' | 'final'
  modo: Modo
  seat: Seat | null
  phase: Fase | null
  round: Round | null
  feedback: Feedback | null
  confirm: Picto[] | null
  /** El plato que se prepara ([QUIERO, plato]): el confirmado o el que pidió la clienta; queda a la vista. */
  pedido: Picto[] | null
  /** Id del plato del momento ("sandwich"): el pedido del Modo B o el que el agente deduce en el Modo A. */
  platoId: string | null
  /** Ingredientes que el servidor aceptó en la fase 1: lo pedido o lo juntado (quedan en la mesa). */
  canasta: Pieza[]
  /** Lo que el servidor aceptó en el plato (fases 2 y 3). */
  plato: Pieza[]
  /** Se vacía la mesa cuando llega la primera ronda de la fase 3. */
  limpiarMesa: boolean
  /** Aviso que se dice y se celebra antes del próximo prompt. */
  aviso: Aviso | null
  /** Aviso que acompaña a la ronda actual. */
  avisoRonda: Aviso | null
  victory: boolean
  summary: Summary | null
  /** El servidor cerró la conexión para siempre: el asiento se abrió en otra pestaña o la sala está ocupada. */
  cerrada: 'reemplazada' | 'ocupada' | null
  /** Mensajes que llegan mientras se muestra un feedback; se aplican al terminarlo. */
  cola: MensajeServidor[]
  /** Cuántos aciertos lleva el jugador en esta partida (para variar las frases). */
  aciertos: number
  recibir: (m: MensajeServidor) => void
  terminarFeedback: () => void
  empezar: (modo: Modo) => void
}

export function piezaDe(opcion: Option, accion: string | null = null): Pieza {
  const ids = opcion.pictos.map((p) => p.id)
  return {
    ing: ids.find((id) => !ACCIONES.includes(id)) ?? null,
    accion: ids.find((id) => ACCIONES.includes(id)) ?? accion,
  }
}

const idPlato = (pictos: Picto[]) => pictos[pictos.length - 1]?.id ?? null

function aplicar(s: EstadoJuego, m: MensajeServidor): Partial<EstadoJuego> {
  switch (m.type) {
    case 'joined':
      return { seat: m.seat, pantalla: 'juego' }
    case 'lobby':
      return { lobby: m }
    case 'vista': {
      const anterior = s.vista
      const cocina = m.etapa === 'cocinar'
      const piezas = m.piezas.map((o) => piezaDe(o))
      let aviso: Aviso | null = null
      if (m.seat === m.turno) {
        if (anterior && anterior.pedido !== m.pedido) {
          aviso = { tipo: 'rol', titulo: '¡Cambiamos de rol!', voz: 'Cambiamos de rol. Ahora pides tú.' }
        } else if (cocina && anterior && anterior.etapa !== 'cocinar') {
          aviso = { tipo: 'rol', titulo: '¡A la cocina!', voz: m.plato ? fraseInicioCocina(m.plato.id) : '' }
        } else if (cocina && m.phase === 3 && anterior?.phase === 2) {
          aviso = { tipo: 'fase', titulo: '¡Ahora sin guía!', voz: fraseFase3() }
        }
      }
      return {
        vista: m, seat: m.seat, phase: m.phase, round: null, confirm: null, lobby: null,
        platoId: m.plato?.id ?? null, pedido: m.plato ? [m.plato] : null,
        canasta: m.phase === 1 ? piezas : [], plato: m.phase === 1 ? [] : piezas,
        pareja: null, aviso,
      }
    }
    case 'partner':
      return {
        pareja: m,
        vista: s.vista && m.ok && m.pieza ? { ...s.vista, piezas: [...s.vista.piezas, m.pieza] } : s.vista,
      }
    case 'round': {
      const base: Partial<EstadoJuego> = {
        round: m,
        seat: m.seat,
        phase: m.phase,
        confirm: null,
        pantalla: 'juego',
        avisoRonda: s.aviso,
        aviso: null,
      }
      if (s.limpiarMesa) {
        base.plato = []
        base.limpiarMesa = false
      }
      return base
    }
    case 'feedback': {
      // shortcut: la canasta vive en el navegador; tras recargar la pestaña empieza vacía hasta el próximo acierto
      if (!m.option_id) return { feedback: m, canasta: [] } // [NO] en la confirmación: el pedido empieza de nuevo
      const opcion = m.ok ? s.round?.options.find((o) => o.id === m.option_id) : undefined
      if (!opcion) return { feedback: m }
      if (s.round?.etapa === 'entender') return { feedback: m }
      const promptAccion = s.round?.prompt.find((p) => ACCIONES.includes(p.id))?.id ?? null
      const pieza = piezaDe(opcion, s.round?.phase === 2 ? promptAccion : null)
      if (s.round?.phase === 1) return { feedback: m, canasta: [...s.canasta, pieza], aciertos: s.aciertos + 1 }
      return { feedback: m, plato: [...s.plato, pieza], aciertos: s.aciertos + 1 }
    }
    case 'confirm': {
      const platoId = idPlato(m.prompt)
      return {
        confirm: m.prompt,
        platoId,
        aviso: null,
      }
    }
    case 'role_swap': {
      if (m.order.length === 0) return { seat: m.seat }
      const platoId = idPlato(m.order)
      // Al reconectar en el Modo B el servidor reenvía el role_swap: mismo asiento, no se borra lo ya armado
      if (s.seat === m.seat && s.pedido) return { pedido: m.order, platoId }
      // B (Yo cocino): la clienta pide desde el inicio. A (Yo pido): Pica le enseña a preparar lo que confirmó
      const aviso: Aviso =
        s.modo === 'B'
          ? { tipo: 'inicio', titulo: '¡Hoy cocinas tú!', voz: platoId ? fraseInicioCocina(platoId) : '', quien: 'cliente' }
          : { tipo: 'rol', titulo: '¡A la cocina!', voz: platoId ? fraseAprender(platoId) : '' }
      return { seat: m.seat, round: null, canasta: [], plato: [], pedido: m.order, platoId, aviso }
    }
    case 'phase_change':
      return {
        phase: m.phase,
        round: null,
        limpiarMesa: m.phase === 3,
        aviso:
          m.phase === 3
            ? { tipo: 'fase', titulo: '¡Ahora sin guía!', voz: fraseFase3() }
            : { tipo: 'fase', titulo: '¡Ya tenemos todo!', voz: fraseFase2(s.platoId) },
      }
    case 'game_over':
      return { pantalla: 'final', victory: m.victory, summary: m.summary, platoId: m.summary.plato.id, jugadores: m.jugadores ?? null }
    case 'error':
      // Mensaje inválido: nunca se muestra como fracaso
      console.warn('servidor:', m.message)
      return {}
  }
}

export const useJuego = create<EstadoJuego>()((set, get) => ({
  lobby: null,
  vista: null,
  pareja: null,
  jugadores: null,
  pantalla: 'inicio',
  modo: 'A',
  seat: null,
  phase: null,
  round: null,
  feedback: null,
  confirm: null,
  pedido: null,
  platoId: null,
  canasta: [],
  plato: [],
  limpiarMesa: false,
  aviso: null,
  avisoRonda: null,
  victory: false,
  summary: null,
  cerrada: null,
  cola: [],
  aciertos: 0,
  empezar: (modo) => set({ modo, aciertos: 0 }),
  recibir: (m) => {
    if ((get().feedback || get().pareja?.pieza) && m.type !== 'joined' && m.type !== 'error') {
      set((s) => ({ cola: [...s.cola, m] }))
      return
    }
    set((s) => aplicar(s, m))
  },
  terminarFeedback: () => {
    set({ feedback: null, pareja: null })
    const cola = get().cola
    set({ cola: [] })
    // Se aplican en orden; si aparece otro feedback, el resto vuelve a esperar
    for (const [i, m] of cola.entries()) {
      set((s) => aplicar(s, m))
      if (get().feedback || get().pareja?.pieza) {
        set({ cola: cola.slice(i + 1) })
        return
      }
    }
  },
}))

export { fraseConfirma, fraseFinal }
