// Servidor simulado (?mock=1): una partida guionada que respeta el contrato de protocol.ts.
// Sirve para trabajar la interfaz sin backend. Con &final=solucion termina con victory=false.
// Respeta el modo elegido (Yo pido / Yo cocino). El plato es el de &plato= (sandwich, ensalada_frutas,
// arroz_con_pollo, ensalada, desayuno); sin &plato= es el sándwich. Se pide, se junta y se cocina ese mismo plato.
import { nuevoId } from './id'
import type { Conexion } from './socket'
import type { Fase, Hint, MensajeCliente, MensajeServidor, Option, Picto, Seat } from './protocol'

const picto = (id: string, label: string): Picto => ({ id, label, img: `/pictos/${id.toLowerCase()}.png` })

// Copiados de datos/catalogo/pictos.json
const P = {
  pan: picto('pan', 'PAN'),
  pollo: picto('pollo', 'POLLO'),
  lechuga: picto('lechuga', 'LECHUGA'),
  tomate: picto('tomate', 'TOMATE'),
  manzana: picto('manzana', 'MANZANA'),
  platano: picto('platano', 'PLÁTANO'),
  naranja: picto('naranja', 'NARANJA'),
  queso: picto('queso', 'QUESO'),
  zanahoria: picto('zanahoria', 'ZANAHORIA'),
  palta: picto('palta', 'PALTA'),
  huevo: picto('huevo', 'HUEVO'),
  leche: picto('leche', 'LECHE'),
  arroz: picto('arroz', 'ARROZ'),
  QUIERO: picto('QUIERO', 'QUIERO'),
  PONER: picto('PONER', 'PONER'),
  CORTAR: picto('CORTAR', 'CORTAR'),
  MEZCLAR: picto('MEZCLAR', 'MEZCLAR'),
  PREPARAR: picto('PREPARAR', 'PREPARAR'),
  SI: picto('SI', 'SÍ'),
  NO: picto('NO', 'NO'),
  sandwich: picto('sandwich', 'SÁNDWICH'),
  ensalada_frutas: picto('ensalada_frutas', 'ENSALADA DE FRUTAS'),
  arroz_con_pollo: picto('arroz_con_pollo', 'ARROZ CON POLLO'),
  ensalada: picto('ensalada', 'ENSALADA'),
  desayuno: picto('desayuno', 'DESAYUNO'),
}
type IdPicto = keyof typeof P

// Copiadas de datos/escenarios/platos.json
type Accion = 'PONER' | 'CORTAR' | 'MEZCLAR'
const RECETAS: Record<string, [Accion, IdPicto | null][]> = {
  sandwich: [['CORTAR', 'pan'], ['CORTAR', 'pollo'], ['PONER', 'lechuga'], ['CORTAR', 'tomate']],
  ensalada_frutas: [['CORTAR', 'manzana'], ['CORTAR', 'platano'], ['CORTAR', 'naranja'], ['MEZCLAR', null]],
  arroz_con_pollo: [['PONER', 'arroz'], ['PONER', 'pollo'], ['CORTAR', 'zanahoria'], ['MEZCLAR', null]],
  ensalada: [['CORTAR', 'lechuga'], ['CORTAR', 'tomate'], ['CORTAR', 'zanahoria'], ['CORTAR', 'palta']],
  desayuno: [['CORTAR', 'pan'], ['CORTAR', 'queso'], ['PONER', 'huevo'], ['PONER', 'leche']],
}
const POOL: IdPicto[] = ['pan', 'pollo', 'lechuga', 'tomate', 'zanahoria', 'palta', 'manzana', 'platano', 'naranja', 'huevo', 'leche', 'queso', 'arroz']
const HUECO: Picto = { id: '?', label: '?', img: '' }

const ingr = (p: Picto): Option => ({ id: p.id, label: p.label, pictos: [p] })
/** Tarjeta de paso de la fase 3: PONER PAN, CORTAR MANZANA o MEZCLAR. */
const paso = ([accion, ing]: [Accion, IdPicto | null]): Option =>
  ing ? { id: `${accion}:${ing}`, label: `${accion} ${P[ing].label}`, pictos: [P[accion], P[ing]] } : { id: accion, label: accion, pictos: [P[accion]] }
// Copiados de datos/catalogo/pictos.json: color y categoría de cada ingrediente (para la pista a5)
const ATRIB: Record<string, { color: string; categoria: string }> = {
  pan: { color: 'marrón', categoria: 'cereal' }, pollo: { color: 'marrón', categoria: 'proteína' },
  lechuga: { color: 'verde', categoria: 'verdura' }, tomate: { color: 'rojo', categoria: 'verdura' },
  zanahoria: { color: 'naranja', categoria: 'verdura' }, palta: { color: 'verde', categoria: 'fruta' },
  manzana: { color: 'rojo', categoria: 'fruta' }, platano: { color: 'amarillo', categoria: 'fruta' },
  naranja: { color: 'naranja', categoria: 'fruta' }, huevo: { color: 'blanco', categoria: 'proteína' },
  leche: { color: 'blanco', categoria: 'lácteo' }, queso: { color: 'amarillo', categoria: 'lácteo' },
  arroz: { color: 'blanco', categoria: 'cereal' },
}
const ingDe = (id: string) => id.split(':').pop() ?? id
/** Pista a5: la categoría si ninguna otra carta la comparte; si no, el color; si ninguno distingue, null. */
function atributo(target: string, options: Option[]): Hint['attribute'] {
  const t = ATRIB[ingDe(target)]
  if (!t) return null
  const otras = options.filter((o) => o.id !== target).map((o) => ATRIB[ingDe(o.id)])
  if (otras.every((a) => a?.categoria !== t.categoria)) return { name: 'categoria', value: t.categoria }
  if (otras.every((a) => a?.color !== t.color)) return { name: 'color', value: t.color }
  return null
}
const hint = (action: Hint['action'], target: string | null = null, speech = '', attribute: Hint['attribute'] = null): Hint => ({
  action,
  kind: ({ a1: 'repetir', a2: 'resaltar', a3: 'reducir', a4: 'mostrar', a5: 'atributo' } as const)[action],
  target: action === 'a2' || action === 'a4' ? target : null,
  speech,
  attribute,
})

interface Ronda {
  phase: Fase
  prompt: Picto[]
  options: Option[]
  /** La sugerida (ayudas a2/a4). */
  correcta: string
  /** Todas las que valen (al juntar, cualquier cosa que falte de la lista). */
  validas?: string[]
  hint: Hint | null
  /** Ayudas anteriores del mismo paso que siguen activas. */
  pistas?: Hint[]
}

// Tramos de la partida, igual que el servidor real (backend/app/game/session.py):
//   pedir (cliente): elige libre los ingredientes del plato (sin ayudas) y lo confirma con SÍ/NO
//   preparar (Yo pido): Pica le enseña a preparar el plato confirmado (fase 2) y luego lo hace sin guía (fase 3)
//   cocinar (Yo cocino): junta los ingredientes en el orden de la receta (fase 1), con guía (fase 2) y sin guía (fase 3)
// El plato que se cocina es SIEMPRE el que se pidió.
export function crearMock(alRecibir: (m: MensajeServidor) => void): Conexion {
  const params = new URLSearchParams(location.search)
  const finalConSolucion = params.get('final') === 'solucion'
  const pedido = params.get('plato') ?? ''
  const plato = RECETAS[pedido] ? pedido : 'sandwich'
  const pasos = RECETAS[plato]
  const platoPicto = P[plato as IdPicto]
  // Ingredientes en el orden en que los usa la receta (como orden_ingredientes en el backend)
  const ingredientes = pasos.map(([, i]) => i).filter((i): i is IdPicto => i !== null)
  const ajenos = POOL.filter((x) => !ingredientes.includes(x))
  let modo = 'A'
  let timers: ReturnType<typeof setTimeout>[] = []
  const emitir = (m: MensajeServidor, ms = 250) => timers.push(setTimeout(() => alRecibir(m), ms))

  let seat: Seat = 'cliente'
  let tramo: 'pedir' | 'preparar' | 'cocinar' = 'pedir'
  let fase: Fase = 1
  let elegidos: IdPicto[] = []
  let k = 0
  let fase3Hechos = 0
  let actual: Ronda | null = null
  let turno = 0
  let ayudas = 0
  let errores = 0

  const enviarRonda = (r: Ronda, ms = 600) => {
    actual = r
    if (r.hint) ayudas += 1
    emitir({ type: 'round', seat, phase: r.phase, turn: turno, prompt: r.prompt, options: r.options, hint: r.hint, pistas: r.pistas ?? [] }, ms)
  }
  const girar = <T,>(xs: T[], n: number) => [...xs.slice(n % xs.length), ...xs.slice(0, n % xs.length)]

  /** Pedir: un ingrediente del plato y tres que no son del plato. */
  const rondaPedir = (): Ronda => {
    const i = elegidos.length
    const ing = ingredientes[i]
    const otros = [0, 1, 2].map((j) => ajenos[(i * 3 + j) % ajenos.length])
    return { phase: 1, prompt: [P.QUIERO, HUECO], options: girar([ing, ...otros], i).map((x) => ingr(P[x])), correcta: ing, hint: null }
  }

  /** Juntar: la lista de la receta en el globo; se busca lo que toca (en orden) entre tres que no son del plato. */
  const rondaJuntar = (): Ronda => {
    const toca = ingredientes[elegidos.length]
    const otros = [0, 1, 2].map((j) => ajenos[(elegidos.length * 3 + j) % ajenos.length])
    return {
      phase: 1,
      prompt: ingredientes.map((x) => P[x]),
      options: girar([toca, ...otros], elegidos.length + 1).map((x) => ingr(P[x])),
      correcta: toca,
      hint: null,
    }
  }

  /** Fase 2 guiada: se pide el paso k. */
  const rondaGuiada = (): Ronda => {
    const [accion, ing] = pasos[k]
    if (!ing) {
      const o = [P.MEZCLAR, P.PONER, P.CORTAR, P.PREPARAR].map(ingr)
      return { phase: 2, prompt: [P.MEZCLAR], options: [o[2], o[0], o[3], o[1]], correcta: 'MEZCLAR', hint: null }
    }
    const otros = [0, 1, 2].map((j) => ajenos[(k * 3 + j) % ajenos.length])
    return { phase: 2, prompt: [P[accion], P[ing]], options: girar([ing, ...otros], k).map((x) => ingr(P[x])), correcta: ing, hint: k === 1 ? hint('a4', ing) : null }
  }

  const rondaFase3 = (h: Hint | null = null): Ronda => {
    const restantes = pasos.slice(fase3Hechos)
    // Las tarjetas que faltan, en otro orden para que no baste con tocar la primera
    const options = [...restantes].reverse().map(paso)
    return { phase: 3, prompt: [P.PREPARAR, platoPicto], options, correcta: paso(restantes[0]).id, hint: h }
  }

  const fin = (victory: boolean) =>
    emitir({ type: 'game_over', victory, summary: { turnos: turno, ayudas, errores, plato: platoPicto, solucion: victory ? [] : pasos.map(paso) } })

  /** Entra a la cocina con el plato pedido. */
  const entrarCocina = (ms: number) => {
    seat = 'vendedor'
    tramo = modo === 'A' ? 'preparar' : 'cocinar'
    fase = tramo === 'preparar' ? 2 : 1
    elegidos = []
    k = 0
    emitir({ type: 'role_swap', seat, order: [P.QUIERO, platoPicto] }, ms)
    enviarRonda(fase === 1 ? rondaJuntar() : rondaGuiada(), ms + 350)
  }

  /** Tras un acierto: avanza el estado y manda lo que sigue. */
  const avanzar = (id: string) => {
    if (fase === 1) {
      elegidos.push(id as IdPicto)
      if (elegidos.length < ingredientes.length) return enviarRonda(tramo === 'pedir' ? rondaPedir() : rondaJuntar())
      if (tramo === 'pedir') {
        actual = null
        return emitir({ type: 'confirm', prompt: [P.QUIERO, platoPicto] }, 600)
      }
      fase = 2
      emitir({ type: 'phase_change', phase: 2 }, 400)
      return enviarRonda(rondaGuiada(), 500)
    }
    if (fase === 2) {
      k += 1
      if (k < pasos.length) return enviarRonda(rondaGuiada())
      fase = 3
      fase3Hechos = 0
      emitir({ type: 'phase_change', phase: 3 }, 400)
      return enviarRonda(rondaFase3(), 500)
    }
    fase3Hechos += 1
    if (fase3Hechos === pasos.length) return fin(!finalConSolucion)
    enviarRonda(rondaFase3())
  }

  // [AYUDA] y los errores suben un escalón de ayuda sobre el mismo tablero, como el servidor real: cada ayuda es
  // más fuerte que las anteriores (repetir < color/categoría < resaltar < dejar dos < mostrar) y se suma a ellas
  const escalar = () => {
    if (!actual) return
    if (tramo === 'pedir') return enviarRonda({ ...actual, hint: null }, 300) // al pedir no hay ayudas
    const orden: Hint['action'][] = ['a1', 'a5', 'a2', 'a3', 'a4']
    const dadas = [...(actual.pistas ?? []), ...(actual.hint ? [actual.hint] : [])]
    const tope = Math.max(-1, ...dadas.map((h) => orden.indexOf(h.action)))
    let options = actual.options
    let nueva: Hint | null = null
    for (const accion of orden.slice(tope + 1)) {
      const attr = accion === 'a5' ? atributo(actual.correcta, options) : null
      if (accion === 'a5' && !attr) continue // ni el color ni la categoría la distinguen
      nueva = hint(accion, actual.correcta, accion === 'a1' ? actual.prompt.map((p) => p.label).join(' ') : '', attr)
      break
    }
    nueva ??= hint('a4', actual.correcta)
    if (nueva.action === 'a3' && options.length > 2) {
      const validas = actual.validas ?? [actual.correcta]
      const otra = options.find((o) => !validas.includes(o.id))!
      options = options.filter((o) => o.id === actual!.correcta || o === otra)
    }
    // repetir no queda como pista; las demás siguen activas
    const pistas = dadas.filter((h) => h.kind !== 'repetir' && h.action !== nueva!.action)
    enviarRonda({ ...actual, options, hint: nueva, pistas }, 300)
  }

  const recibir = (m: MensajeCliente) => {
    switch (m.type) {
      case 'join':
        modo = m.modo === 'B' ? 'B' : 'A'
        if (modo === 'B' && !actual && seat === 'cliente') {
          // "Yo cocino": la clienta pide el plato desde el inicio
          emitir({ type: 'joined', seat: 'vendedor', seat_token: m.seat_token ?? nuevoId() })
          entrarCocina(300)
          return
        }
        emitir({ type: 'joined', seat, seat_token: m.seat_token ?? nuevoId() })
        if (actual) enviarRonda(actual)
        else enviarRonda(rondaPedir())
        return
      case 'tap': {
        if (!actual || !actual.options.some((o) => o.id === m.option_id)) return // id ausente: se ignora
        turno += 1
        const ok = (actual.validas ?? [actual.correcta]).includes(m.option_id)
        emitir({ type: 'feedback', ok, npc: [ok ? P.SI : P.NO], option_id: m.option_id }, 150)
        if (ok) avanzar(m.option_id)
        else {
          errores += 1
          escalar()
        }
        return
      }
      case 'help':
        if (tramo !== 'pedir') escalar() // al pedir no hay botón AYUDA
        return
      case 'answer':
        if (m.value === 'NO') {
          // El pedido se reinicia con amabilidad, sin contar error
          emitir({ type: 'feedback', ok: true, npc: [], option_id: null }, 150)
          elegidos = []
          enviarRonda(rondaPedir())
          return
        }
        entrarCocina(150) // se cocina el mismo plato que se confirmó
        return
    }
  }

  return {
    enviar: (m) => recibir(m),
    cerrar: () => {
      timers.forEach(clearTimeout)
      timers = []
    },
  }
}
