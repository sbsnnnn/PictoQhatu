import catalogo from '../../../../datos/catalogo/pictos.json'
import { nuevoId } from './id'
import { crearMock } from './mockServidor'
import type { CodigoSala, Fase, MensajeServidor, Option, Picto, Seat, VistaSala } from './protocol'
import { PLATOS } from './recetas'
import type { Conexion } from './socket'

function picto(id: string): Picto {
  const banco: Record<string, { etiqueta: string; img: string }> = {
    ...catalogo.ingredientes, ...catalogo.acciones, ...catalogo.platos, ...catalogo.control,
  }
  const p = banco[id]
  return { id, label: p?.etiqueta ?? PLATOS[id]?.nombre.toUpperCase() ?? id, img: p?.img ?? "" }
}

const opcion = (id: string): Option => ({ id, label: picto(id).label, pictos: [picto(id)] })
export const pictosSalaMock = ['pan', 'tomate', 'queso', 'manzana', 'lechuga', 'zanahoria'].map(picto)
export const codigoDemo: CodigoSala = { sala: 'pan-tomate-queso', codigo: pictosSalaMock.slice(0, 3) }

/** Ensaya los dos asientos con el mismo servidor simulado que usa el modo solitario. */
export function crearMockCoop(sala: string, emitir: (m: MensajeServidor) => void): Conexion {
  const seleccionado = new URLSearchParams(location.search).get('plato') ?? ''
  const id = Object.hasOwn(PLATOS, seleccionado) ? seleccionado : 'sandwich'
  const plato = picto(id)
  const pasos = PLATOS[id].pasos
  const ingredientes = [...new Set(pasos.flatMap(([, ing]) => ing ? [ing] : []))]
  const timers = new Set<ReturnType<typeof setTimeout>>()
  let canal: Conexion | null = null
  let etapa: VistaSala['etapa'] = 'pedir'
  let intentos = 0
  let ayudas = 0
  let rondaEntender: MensajeServidor & { type: 'round' }
  const join = { type: 'join', alias: '', avatar: 'manzana', seat_token: null } as const

  function despues(f: () => void, ms = 600) {
    const t = setTimeout(() => { timers.delete(t); f() }, ms)
    timers.add(t)
  }

  function vista(seat: Seat, turno: Seat, e: VistaSala['etapa'], phase: Fase, pedido: number, conPlato = false) {
    etapa = e
    emitir({ type: 'vista', seat, turno, etapa, phase, pedido, plato: conPlato ? plato : null, piezas: [] })
  }

  function interpretar() {
    vista('vendedor', 'vendedor', 'entender', 1, 2)
    rondaEntender = {
      type: 'round', seat: 'vendedor', phase: 1, etapa: 'entender', turn: 0,
      prompt: [picto('QUIERO'), ...ingredientes.map(picto)],
      options: [...Object.keys(PLATOS).filter((p) => p !== id).slice(0, 3), id].map(opcion), hint: null,
    }
    emitir(rondaEntender)
  }

  function cambiarPedido() {
    emitir({ type: 'role_swap', seat: 'vendedor', order: [] })
    vista('vendedor', 'cliente', 'pedir', 1, 2)
    ingredientes.forEach((ing, i) => despues(() => {
      emitir({ type: 'partner', option_id: ing, ok: true, pieza: opcion(ing) })
    }, 700 * (i + 1)))
    despues(interpretar, 700 * (ingredientes.length + 1))
  }

  function cocinar(pedido: number) {
    canal?.cerrar()
    const usuarioCocina = pedido === 2
    const seat = usuarioCocina ? 'vendedor' : 'cliente'
    vista(seat, 'vendedor', 'cocinar', 1, pedido, true)
    let fase: Fase = 1
    let indice = 0
    let anterior: Extract<MensajeServidor, { type: 'round' }> | null = null
    canal = crearMock((m) => {
      if (m.type === 'round') {
        if (m.phase !== fase) {
          fase = m.phase
          indice = 0
          vista(seat, 'vendedor', 'cocinar', fase, pedido, true)
        }
        anterior = m
        if (usuarioCocina) {
          emitir(m)
        } else {
          const option_id = fase === 1 ? ingredientes[indice]
            : fase === 2 ? pasos[indice][1] ?? pasos[indice][0] : pasos[indice].filter(Boolean).join(':')
          indice += 1
          despues(() => canal?.enviar({ type: 'tap', option_id, ms: 0 }))
        }
      } else if (m.type === 'feedback') {
        if (usuarioCocina) {
          emitir(m)
        } else if (m.option_id && anterior) {
          const o = anterior.options.find((x) => x.id === m.option_id)
          const pieza = o && fase === 2 && o.id !== 'MEZCLAR'
            ? { ...o, pictos: [anterior.prompt[0], ...o.pictos] } : o
          emitir({ type: 'partner', option_id: m.option_id, ok: m.ok, pieza: pieza ?? null })
        }
      } else if (m.type === 'game_over') {
        if (usuarioCocina) {
          const { turnos, errores, ayudas: totalAyudas } = m.summary
          emitir({ ...m, jugadores: {
            '1': { turnos: turnos + intentos, ayudas: totalAyudas + ayudas, errores },
            '2': { turnos: pasos.length * 2 + ingredientes.length, ayudas: 0, errores: 0 },
          } })
        } else cambiarPedido()
      }
    })
    canal.enviar({ ...join, modo: 'B' })
  }

  function comenzar(token: string) {
    emitir({ type: 'joined', seat: 'cliente', seat_token: token })
    const pictos = sala.split('-').map(picto)
    emitir({ type: 'lobby', sala, codigo: pictos, presentes: 1 })
    despues(() => {
      vista('cliente', 'cliente', 'pedir', 1, 1)
      canal = crearMock((m) => {
        if (m.type === 'round' || m.type === 'feedback') emitir(m)
        if (m.type === 'confirm') {
          vista('cliente', 'vendedor', 'entender', 1, 1)
          despues(() => {
            vista('cliente', 'cliente', 'confirmar', 1, 1, true)
            emitir(m)
          })
        }
      })
      canal.enviar({ ...join, modo: 'A' })
    }, 1200)
  }

  function pista() {
    ayudas += 1
    const hint: typeof rondaEntender.hint = ayudas === 1
      ? { action: 'a5', kind: 'atributo', target: null, attribute: null, speech: 'Lleva ' + picto(ingredientes[0]).label.toLowerCase() }
      : { action: 'a2', kind: 'resaltar', target: id, attribute: null, speech: '' }
    rondaEntender = { ...rondaEntender, turn: intentos, hint }
    emitir(rondaEntender)
  }

  return {
    enviar(m) {
      if (m.type === 'join') comenzar(m.seat_token ?? nuevoId())
      else if (m.type === 'answer' && etapa === 'confirmar') {
        if (m.value === 'SI') cocinar(1)
        else {
          vista('cliente', 'cliente', 'pedir', 1, 1)
          canal?.enviar(m)
        }
      }
      else if (etapa !== 'entender') canal?.enviar(m)
      else if (rondaEntender && m.type === 'help') pista()
      else if (rondaEntender && m.type === 'tap' && rondaEntender.options.some((o) => o.id === m.option_id)) {
        intentos += 1
        const ok = m.option_id === id
        emitir({ type: 'feedback', ok, npc: [picto(ok ? 'SI' : 'NO')], option_id: m.option_id })
        if (ok) {
          vista('vendedor', 'cliente', 'confirmar', 1, 2, true)
          despues(() => cocinar(2))
        } else pista()
      }
    },
    cerrar() {
      canal?.cerrar()
      timers.forEach(clearTimeout)
      timers.clear()
    },
  }
}
