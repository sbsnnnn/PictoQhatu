// Lo que dicen los personajes. Las frases son cortas, cálidas y cambian cada vez para que no suene a robot:
// nunca se repite la misma frase dos veces seguidas. El servidor solo decide la ayuda; las palabras son de aquí.
import type { Hint, Option, Picto } from './protocol'

const ultimo = new Map<string, string>()

/** Elige una frase al azar distinta de la última que se dijo en ese grupo. */
function variar(grupo: string, opciones: string[]): string {
  const previa = ultimo.get(grupo)
  const posibles = opciones.length > 1 ? opciones.filter((o) => o !== previa) : opciones
  const elegida = posibles[Math.floor(Math.random() * posibles.length)]
  ultimo.set(grupo, elegida)
  return elegida
}

// Artículo + nombre de cada ingrediente y plato, para hablar con naturalidad ("el pollo", "la lechuga")
const CON_ARTICULO: Record<string, string> = {
  pan: 'el pan', pollo: 'el pollo', lechuga: 'la lechuga', tomate: 'el tomate', zanahoria: 'la zanahoria', palta: 'la palta',
  manzana: 'la manzana', platano: 'el plátano', naranja: 'la naranja', huevo: 'el huevo', leche: 'la leche', queso: 'el queso',
  arroz: 'el arroz',
}
const PLATO_PEDIDO: Record<string, string> = {
  ensalada_frutas: 'una ensalada de frutas', arroz_con_pollo: 'un arroz con pollo', sandwich: 'un sándwich',
  ensalada: 'una ensalada', desayuno: 'un desayuno',
}
const PLATO_NOMBRE: Record<string, string> = {
  ensalada_frutas: 'la ensalada de frutas', arroz_con_pollo: 'el arroz con pollo', sandwich: 'el sándwich',
  ensalada: 'la ensalada', desayuno: 'el desayuno',
}
const CATEGORIA: Record<string, string> = {
  fruta: 'una fruta', verdura: 'una verdura', proteína: 'una proteína', cereal: 'un cereal', lácteo: 'un lácteo',
}

export const platoPedido = (id: string) => PLATO_PEDIDO[id] ?? id
export const platoNombre = (id: string) => PLATO_NOMBRE[id] ?? id
const conArticulo = (id: string) => CON_ARTICULO[id] ?? id
const esFemenino = (id: string) => conArticulo(id).startsWith('la ')
/** "cortado" o "cortada", "ponlo" o "ponla": concuerda con el ingrediente. */
const genero = (id: string, masc: string, fem: string) => (esFemenino(id) ? fem : masc)

/**
 * Adónde va cada cosa que se PONE, según el plato: lo mismo que muestra la animación de la mesa.
 * (la leche se sirve en el vaso, el queso va sobre el pan, el tomate dentro del sándwich...)
 */
const DONDE_PONER: Record<string, Record<string, string>> = {
  sandwich: { lechuga: 'sobre el pollo' },
  arroz_con_pollo: { arroz: 'en el plato', pollo: 'sobre el arroz' },
  desayuno: { huevo: 'en su platito', leche: 'en el vaso' },
}
const dondePoner = (platoId: string | null, ing: string) => (platoId && DONDE_PONER[platoId]?.[ing]) || 'en el plato'

// ---------------- Preguntas de la ronda ----------------
/**
 * seat dice quién juega la fase 1: el cliente PIDE (elige libre) y el cocinero JUNTA los ingredientes de la receta,
 * que están en la lista del globo (prompt).
 */
export function fraseRonda(prompt: Picto[], fase: number, yaEligio: number, platoId: string | null, seat: 'cliente' | 'vendedor' = 'cliente'): string {
  if (fase === 1 && seat === 'vendedor') {
    // Se junta en el orden que da la IA (el de la receta): se nombra lo que toca, que también brilla en la lista
    const plato = platoId ? platoNombre(platoId) : 'el plato'
    const sig = prompt[Math.min(yaEligio, prompt.length - 1)]?.id ?? ''
    const x = conArticulo(sig)
    if (yaEligio === 0)
      return variar('juntar-inicio', [`Vamos a juntar lo que lleva ${plato}. Primero, busca ${x}.`, `Para ${plato}, primero necesitamos ${x}. ${genero(sig, 'Búscalo', 'Búscala')}.`])
    if (yaEligio >= prompt.length - 1) return variar('juntar-ultimo', [`Por último, busca ${x}.`, `¡Ya casi! Falta ${x}.`])
    return variar('juntar', [`¡Bien! Ahora busca ${x}.`, `Ahora necesitamos ${x}.`, `Sigue con ${x}. ¿Dónde está?`])
  }
  if (fase === 1) {
    if (yaEligio === 0)
      return variar('f1-inicio', ['¿Qué quieres comer hoy? Toca los ingredientes que te gusten.', 'Vamos a armar tu plato. ¿Con qué ingrediente empezamos?'])
    return variar('f1', [
      '¿Y qué más le ponemos?',
      '¡Muy bien! ¿Qué otro ingrediente quieres?',
      'Sigue eligiendo. Tú decides.',
      '¿Qué te gustaría agregar ahora?',
      'Ahora, ¿qué más?',
    ])
  }
  if (fase === 3) {
    if (yaEligio === 0) return variar('f3-inicio', ['Ahora sin guía. ¿Cuál es el primer paso?', 'Ahora te toca a ti. ¿Con qué paso empezamos?'])
    return variar('f3', ['¿Y ahora qué sigue?', 'Tú puedes. ¿Cuál es el siguiente paso?', '¿Qué toca ahora?', 'Muy bien. ¿Y después?'])
  }
  // Fase 2: la clienta pide un paso concreto ([PONER] + [PAN])
  const accion = prompt.find((p) => ['PONER', 'CORTAR', 'MEZCLAR', 'PREPARAR'].includes(p.id))?.id
  const ing = prompt.find((p) => CON_ARTICULO[p.id])?.id
  const plato = platoId ? platoNombre(platoId) : 'el plato'
  if (accion === 'MEZCLAR' || !ing) return variar('f2-mezclar', ['Ya casi. Ahora hay que mezclar todo.', 'Ahora, ¡a mezclar!', `Falta mezclar ${plato}. Toca mezclar.`])
  const x = conArticulo(ing)
  // Las frases dicen lo mismo que hará la animación: CORTAR corta con el cuchillo, PONER solo pone (no corta)
  if (accion === 'CORTAR')
    return variar('f2-cortar', [`Corta ${x}, por favor.`, `Ahora hay que cortar ${x}.`, `Vamos a cortar ${x}.`, `Necesito ${x} ${genero(ing, 'cortado', 'cortada')}.`])
  if (platoId === 'desayuno' && ing === 'leche')
    return variar('f2-leche', ['Sirve la leche en el vaso, por favor.', 'Ahora la leche. Vamos a servirla en el vaso.'])
  const donde = dondePoner(platoId, ing)
  return variar('f2-poner', [`Pon ${x} ${donde}.`, `Ahora pon ${x} ${donde}.`, `Agrega ${x}, por favor.`, `Busca ${x} y ${genero(ing, 'ponlo', 'ponla')} ${donde}.`])
}

/** Primer pedido del cliente en el Modo B. */
export const fraseInicioCocina = (platoId: string) =>
  variar('inicio-b', [
    `¡Hola! Tengo mucha hambre. ¿Me preparas ${platoPedido(platoId)}?`,
    `¡Buenas! Quiero ${platoPedido(platoId)}. ¿Me ${platoPedido(platoId).startsWith('una ') ? 'la' : 'lo'} preparas?`,
  ])

export const fraseInicioPedido = () =>
  variar('inicio-a', ['¡Hola! Soy Pica, la cocinera. Tú pides y después lo preparamos juntos.', '¡Hola! Soy Pica. ¿Qué quieres comer hoy? Después lo cocinamos.'])

// ---------------- Respuestas a lo que toca el jugador ----------------
export const fraseAcierto = () =>
  variar('ok', ['¡Muy bien!', '¡Eso es!', '¡Perfecto!', '¡Qué bien lo haces!', '¡Excelente!', '¡Así se hace!', '¡Justo ese!'])

export const fraseError = () =>
  variar('no', ['Casi. Probemos otra vez.', 'Mmm, mira con calma.', 'No pasa nada. Inténtalo de nuevo.', 'Casi, casi. Tú puedes.', 'Esa no es. Mira otra vez.'])

export const fraseSiNo = () => variar('no-conf', ['Está bien. Elijamos otra vez.', 'Sin problema. Pidamos de nuevo.'])

// ---------------- Ayudas del agente ----------------
export function fraseAyuda(hint: Hint, prompt: Picto[], opciones: Option[], fase: number, platoId: string | null): string {
  switch (hint.kind) {
    case 'repetir':
      return `Te lo digo otra vez. ${fraseRonda(prompt, fase, 1, platoId)}`
    case 'resaltar':
      return variar('a2', ['Mira, te ayudo. Es la que brilla.', 'Fíjate en la que brilla.', 'Te doy una ayudita: mira la que brilla.'])
    case 'reducir':
      return variar('a3', ['Te dejo solo dos para que sea más fácil.', 'Quité algunas. Ahora son solo dos.'])
    case 'mostrar': {
      const meta = opciones.find((o) => o.id === hint.target)
      return meta ? `Esta es: ${meta.label.toLowerCase()}. Tócala.` : 'Esta es. Tócala.'
    }
    case 'atributo': {
      const a = hint.attribute
      if (!a) return 'Piensa con calma. Tú puedes.'
      if (a.name === 'color') return variar('a5c', [`Una pista: es de color ${a.value}.`, `Mira bien. Es de color ${a.value}.`])
      return variar('a5k', [`Una pista: es ${CATEGORIA[a.value] ?? a.value}.`, `Piensa en esto: es ${CATEGORIA[a.value] ?? a.value}.`])
    }
  }
}

/** Al sumar una ayuda, se recuerda la pista de color o categoría que ya se dio (no se borra). */
export function fraseRecordar(a: { name: 'color' | 'categoria'; value: string }): string {
  return a.name === 'color' ? `Recuerda: es de color ${a.value}.` : `Recuerda: es ${CATEGORIA[a.value] ?? a.value}.`
}

// ---------------- Cambios de momento y final ----------------
const loLa = (platoId: string) => (platoNombre(platoId).startsWith('la ') ? 'la' : 'lo')
/** Tras confirmar el pedido en "Yo pido": Pica le enseña a preparar ese plato (con guía y luego sin guía). */
export const fraseAprender = (platoId: string) => `${fraseConfirmaOk()} Ahora te enseño a preparar ${platoNombre(platoId)}.`
/** Ya juntó todo: empieza la preparación guiada. */
export const fraseFase2 = (platoId: string | null) =>
  variar('f2-cambio', [`Juntaste todo lo que lleva. Ahora vamos a preparar ${platoId ? platoNombre(platoId) : 'el plato'}.`, '¡Muy bien, juntaste todo! Ahora, a cocinar.'])
export const fraseFase3 = () =>
  variar('f3-cambio', ['¡Qué bien! Ahora hazlo sin guía. Si lo necesitas, toca AYUDA.', '¡Muy bien! Ahora armas el plato tú, paso a paso. La ayuda sigue ahí.'])
export const fraseConfirma = (platoId: string) => `¿Quieres ${platoPedido(platoId)}?`
export const fraseConfirmaOk = () => variar('conf-ok', ['¡Qué rico! Buen pedido.', '¡Excelente elección!', '¡Qué buena idea!'])

export function fraseFinal(victoria: boolean, platoId: string, modo: 'A' | 'B'): string {
  const plato = platoNombre(platoId)
  if (!victoria) return `Así se prepara ${plato}. ¡Lo hacemos juntos otra vez!`
  if (modo === 'A')
    return variar('fin-a', [`¡Pediste ${platoPedido(platoId)} y ${loLa(platoId)} preparaste! ¡Eres todo un chef!`, `¡Lo lograste! Ya sabes cómo se prepara ${plato}.`])
  return variar('fin', [
    `¡Lo lograste! Preparaste ${plato}. ¡Eres todo un chef!`,
    `¡Qué rico quedó ${plato}! ¡Bravo!`,
    `¡Plato terminado! ${plato[0].toUpperCase()}${plato.slice(1)} quedó ${plato.startsWith('la ') ? 'deliciosa' : 'delicioso'}.`,
    `¡Felicitaciones, chef! Cocinaste ${plato}.`,
  ])
}

// ---------------- Lectura de cartas (la voz recorre las cartas y cada una se enciende) ----------------
const ACCIONES_PASO = ['PONER', 'CORTAR', 'MEZCLAR', 'PREPARAR']

/** Lo que dice la voz al encender una carta: la misma palabra que está escrita en ella, para unir sonido y texto. */
export const fraseCarta = (o: Option) => o.label.toLocaleLowerCase('es')

/**
 * Solo en la fase 2 (guiada) hay algo pedido concreto: [PONER]+[PAN], [CORTAR]+[MANZANA] o [MEZCLAR].
 * Devuelve el picto del globo que se enciende al final y la frase que lo acompaña.
 * En la fase 1 el niño elige libre y en la fase 3 lo hace solo: ahí no se señala nada.
 */
export function pedidoDeRonda(prompt: Picto[], fase: number): { picto: string; frase: string } | null {
  if (fase !== 2) return null
  const accion = prompt.find((p) => ACCIONES_PASO.includes(p.id))?.id
  const ing = prompt.find((p) => CON_ARTICULO[p.id])?.id
  if (!ing) return accion === 'MEZCLAR' ? { picto: 'MEZCLAR', frase: variar('busca-m', ['Busca mezclar.', '¿Dónde está mezclar?']) } : null
  const x = conArticulo(ing)
  // Las cartas de la fase 2 muestran el ingrediente entero (todavía no está cortado): se busca tal como se ve
  return { picto: ing, frase: variar('busca', [`¿Dónde está ${x}?`, `Busca ${x}.`, `¿Cuál es ${x}?`]) }
}
