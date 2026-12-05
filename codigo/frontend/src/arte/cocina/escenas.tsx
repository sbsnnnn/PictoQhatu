// Escenas animadas de cada plato. Cada paso que el servidor acepta se ve "de verdad" en la mesa:
// el cuchillo corta y los trozos saltan al cuenco, el pan se rebana y el sándwich se arma capa por capa,
// el arroz se sirve desde su tazón, la cuchara mezcla y todo lo de adentro se mueve.
// Solo es dibujo: lo que está en la mesa lo decide el servidor.
import catalogo from '../../../../../datos/catalogo/pictos.json'
import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import { PLATOS } from '../../lib/recetas'
import { LINEA } from '../ingredientes'
import { URL_NOTO } from '../noto'
import type { Pieza } from '../Mesa'
import { ESCENAS } from '../platos'
import { Aparece, arco, CucharaNoto, ManoPalmaNoto, ManoPinzaNoto, ms, Mueve, Noto, Picar, Sombra, tiempoGolpe, Tiras, useEtapa, useNuevas } from './base'
import { enMesa, HUEVO_EN_SARTEN, trozosAterrizados, URL_SARTEN } from './formas'
import * as T from './piezas'

const sw = { stroke: LINEA, strokeWidth: 3, strokeLinejoin: 'round', strokeLinecap: 'round' } as const

export interface Destino {
  x: number
  y: number
  size: number
  desvanece?: boolean
  /** Para PONER: el dibujo listo para servir que vuela en lugar del ingrediente entero (formas.tsx). */
  forma?: string
}

export interface PropsEscena {
  piezas: Pieza[]
  reducir: boolean
  completo: boolean
}

export interface EscenaCocina {
  Dibujo: (p: PropsEscena) => ReactNode
  /** Adónde vuela la última pieza aceptada (unidades de la mesa). */
  destino: (piezas: Pieza[]) => Destino | null
  /** Cuánto dura en la mesa la animación de la última pieza (ms). */
  duracion: (piezas: Pieza[], completo: boolean) => number
}

// ============================================================================================
// Ayudas comunes
// ============================================================================================

/** Puntos de corte repartidos sobre un ingrediente de ancho `size` centrado en x. */
const puntosCorte = (x: number, y: number, size: number, tiras: number): [number, number][] =>
  Array.from({ length: tiras - 1 }, (_, j) => [x - size / 2 + (size * (j + 1)) / tiras, y])

/** Plan de un paso de cortar: cuándo cae cada golpe, cuándo aparecen los trozos y cuándo terminan de saltar. */
function planCorte(tiras: number, trozos: number, porGolpe = 380, retraso = 250) {
  const golpes = Array.from({ length: tiras - 1 }, (_, i) => tiempoGolpe(retraso, i, porGolpe))
  const enTrozos = golpes[golpes.length - 1] + 260
  const saltan = enTrozos + 180
  const fin = saltan + (trozos - 1) * 130 + 560
  return { retraso, porGolpe, golpes, enTrozos, saltan, fin }
}

/** Lugar n en una superficie elíptica (cuenco o montículo): reparto parejo, siempre igual. */
function lugar(n: number, cx: number, cy: number, rx: number, ry: number, total = 16) {
  const r = Math.sqrt((n + 0.6) / total)
  const a = n * 2.39996
  return { x: cx + Math.cos(a) * r * rx, y: cy + Math.sin(a) * r * ry - (n % 3) * 1.2, rot: ((n * 47) % 60) - 30 }
}

/** Mezcla: cuadros clave para ir del lugar a hasta el lugar b dando vueltas alrededor del centro. */
function orbita(a: { x: number; y: number }, b: { x: number; y: number }, c: { x: number; y: number; rx: number; ry: number }, vueltas: number, salto: number, k: number) {
  const ang = (p: { x: number; y: number }) => Math.atan2((p.y - c.y) / c.ry, (p.x - c.x) / c.rx)
  const rad = (p: { x: number; y: number }) => Math.min(1, Math.hypot((p.x - c.x) / c.rx, (p.y - c.y) / c.ry))
  const a0 = ang(a)
  let a1 = ang(b)
  while (a1 < a0) a1 += Math.PI * 2
  a1 += Math.PI * 2 * Math.floor(vueltas)
  const r0 = rad(a)
  const r1 = rad(b)
  const n = 28
  const x: number[] = []
  const y: number[] = []
  const rotate: number[] = []
  for (let i = 0; i <= n; i++) {
    const u = i / n
    const t = a0 + (a1 - a0) * u
    // al pasar por el centro el radio se achica un poco: los trozos se cruzan entre sí
    const r = (r0 + (r1 - r0) * u) * (1 - 0.35 * Math.sin(Math.PI * u) * ((k % 2) * 0.6 + 0.4))
    x.push(c.x + Math.cos(t) * r * c.rx - a.x)
    y.push(c.y + Math.sin(t) * r * c.ry - a.y - Math.abs(Math.sin(u * Math.PI * (2 + (k % 3)))) * salto)
    rotate.push(u * (k % 2 ? 300 : -260))
  }
  return { x, y, rotate }
}

type EstadoMezcla = 'no' | 'anim' | 'hecho'

/** Envoltura de un trozo que puede ser mezclado: se queda en a, o gira hasta b. */
function Mezclable({ estado, a, b, c, vueltas = 2, salto = 3, k, retraso = 300, dur = 2300, children }: { estado: EstadoMezcla; a: { x: number; y: number }; b: { x: number; y: number }; c: { x: number; y: number; rx: number; ry: number }; vueltas?: number; salto?: number; k: number; retraso?: number; dur?: number; children: ReactNode }) {
  if (estado === 'no') return <>{children}</>
  const o = orbita(a, b, c, vueltas, salto, k)
  return (
    <Mueve anim={estado === 'anim'} cuadros={o} dur={dur} retraso={retraso + (k % 4) * 30} ease="linear">
      {children}
    </Mueve>
  )
}

/** Un trozo dibujado (de piezas.tsx) en su sitio, con escala y giro. */
const Trozo = ({ dibujo, escala = 1, rot = 0 }: { dibujo: ReactNode; escala?: number; rot?: number }) => <g transform={`rotate(${rot}) scale(${escala})`}>{dibujo}</g>

/** La cuchara entra, da vueltas en una elipse y se va. */
function CucharaGira({ c, dur = 2700, vueltas = 2.5 }: { c: { x: number; y: number; rx: number; ry: number }; dur?: number; vueltas?: number }) {
  const n = 40
  const x = Array.from({ length: n + 1 }, (_, i) => c.x + Math.cos((i / n) * Math.PI * 2 * vueltas) * c.rx)
  const y = Array.from({ length: n + 1 }, (_, i) => c.y + Math.sin((i / n) * Math.PI * 2 * vueltas) * c.ry)
  const op = x.map((_, i) => (i === 0 || i === n ? 0 : 1))
  return (
    <motion.g initial={{ x: x[0], y: y[0] - 20, opacity: 0 }} animate={{ x, y, opacity: op }} transition={{ duration: ms(dur) / 1000, ease: 'linear' }}>
      <CucharaNoto />
    </motion.g>
  )
}

// ---------- Bases dibujadas (mismo trazo que las bases de platos.tsx) ----------
function TablaCortar({ x, y, w }: { x: number; y: number; w: number }) {
  return (
    <g>
      <Sombra x={x} y={y + 10} rx={w / 2 + 2} ry={4} o={0.12} />
      <rect x={x - w / 2} y={y - 2} width={w} height={9} rx={4.5} fill="#C98B4B" {...sw} strokeWidth={2.4} />
      <rect x={x - w / 2} y={y - 10} width={w} height={14} rx={7} fill="#E9BB7A" {...sw} strokeWidth={2.4} />
      <path d={`M${x - w / 3} ${y - 5}h${w / 3}M${x - w / 8} ${y - 1}h${w / 3}`} stroke="#D29A55" strokeWidth={1.8} strokeLinecap="round" />
      <circle cx={x + w / 2 - 7} cy={y - 3} r={2.6} fill="#C98B4B" stroke={LINEA} strokeWidth={1.6} />
    </g>
  )
}

/** El cuenco de platos.tsx, movido y escalado: fondo (borde de atrás) y frente por separado. */
function cuenco(color: string, cx: number, cy: number, k: number) {
  const t = `translate(${cx} ${cy}) scale(${k}) translate(-110 -92)`
  return {
    fondo: (
      <g transform={t}>
        <ellipse cx="110" cy="150" rx="70" ry="9" fill="#000" opacity="0.12" />
        <ellipse cx="110" cy="92" rx="80" ry="22" fill="#fff" {...sw} />
        <ellipse cx="110" cy="94" rx="70" ry="16" fill="#E9F0F5" stroke={LINEA} strokeWidth="2" />
      </g>
    ),
    frente: (
      <g transform={t}>
        <path d="M30 92c0 46 38 62 80 62s80-16 80-62c-18 18-46 22-80 22S48 110 30 92Z" fill={color} {...sw} />
        <path d="M44 112c14 22 40 32 66 32-8-4-12-10-14-20-18-2-36-4-52-12Z" fill="#000" opacity="0.1" />
        <path d="M44 100c14 6 30 9 46 10" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.5" />
      </g>
    ),
  }
}

// ============================================================================================
// Ensaladas (de frutas y verde): tabla de picar a la izquierda, cuenco a la derecha
// ============================================================================================

interface CorteCfg {
  trozo: ReactNode
  /** cuántos trozos salen */
  n: number
  escala: number
  /** tamaño del ingrediente entero sobre la tabla */
  size: number
  /** tiras en que lo divide el cuchillo */
  tiras: number
  /** Si el paso es PONER: llega ya listo (esta forma de formas.tsx) y cae directo al cuenco, sin cuchillo. */
  forma?: string
}

/** Plan de un paso de poner: los trozos llegan sobre el cuenco y caen uno por uno. */
const planPoner = (n: number) => ({ primero: 120, porTrozo: 130, cae: 460, fin: 120 + (n - 1) * 130 + 460 + 250 })

const TABLA = { x: 46, y: 134, w: 80 }
const SOBRE_TABLA = TABLA.y - 9

function escenaEnsalada(opciones: { color: string; cortes: Record<string, CorteCfg>; salteoFinal: boolean }): EscenaCocina {
  const C = { x: 144, y: 86, rx: 40, ry: 8 }
  const bowl = cuenco(opciones.color, 144, 92, 0.72)
  const cfg = (p: Pieza) => (p.ing ? opciones.cortes[p.ing] : undefined)
  const pos = (c: CorteCfg) => ({ x: TABLA.x, y: SOBRE_TABLA - c.size * 0.42 })
  // El texto manda: CORTAR usa la tabla y el cuchillo; PONER deja caer los trozos listos directo al cuenco
  const LLEGA = { x: C.x, y: C.y - 36, size: 46 }
  const poner = (p: Pieza) => p.accion === 'PONER' && !!cfg(p)?.forma
  const finPaso = (p: Pieza, c: CorteCfg) => (poner(p) ? planPoner(c.n).fin : planCorte(c.tiras, c.n).fin)
  const MEZCLA = 2900

  function Dibujo({ piezas, reducir, completo }: PropsEscena) {
    const nuevas = useNuevas(piezas.length)
    const anim = (i: number) => !reducir && i >= nuevas && i === piezas.length - 1
    const iMezcla = piezas.findIndex((p) => p.accion === 'MEZCLAR')
    const salteo = opciones.salteoFinal && completo
    const estadoMezcla: EstadoMezcla = iMezcla >= 0 ? (anim(iMezcla) ? 'anim' : 'hecho') : salteo ? (anim(piezas.length - 1) || !reducir ? 'anim' : 'hecho') : 'no'
    const ultima = piezas[piezas.length - 1]
    const ultimaCfg = ultima && cfg(ultima)
    // El salteo final espera a que el último trozo caiga
    const retrasoSalteo = salteo && ultimaCfg && anim(piezas.length - 1) ? finPaso(ultima, ultimaCfg) : 200
    let k0 = 0
    const pasos = piezas.map((p, i) => {
      const c = cfg(p)
      if (!c) return null
      const r = { p, c, i, k0 }
      k0 += c.n
      return r
    })
    // Con el plato terminado (pantalla final, portada) se retira la tabla y el cuenco queda al centro
    const ultimaAnim = anim(piezas.length - 1)
    const conTabla = !completo || (ultimaAnim && ultima?.accion === 'CORTAR')
    const centrar = completo && !ultimaAnim
    return (
      <g transform={centrar ? 'translate(-34 0)' : undefined}>
        <Aparece ver={conTabla} dur={400}>
          <TablaCortar {...TABLA} />
        </Aparece>
        {bowl.fondo}
        {/* Los trozos dentro del cuenco */}
        {pasos.map((r) =>
          r ? (
            <TrozosAlCuenco key={r.i} c={r.c} k0={r.k0} total={16} anim={anim(r.i)} desde={pos(r.c)} llega={poner(r.p) ? LLEGA : null} C={C} mezcla={estadoMezcla} salteo={salteo && iMezcla < 0} retrasoMezcla={salteo && iMezcla < 0 ? retrasoSalteo : 300} />
          ) : null,
        )}
        {iMezcla >= 0 && anim(iMezcla) && <CucharaGira c={{ x: C.x - 2, y: C.y + 6, rx: 28, ry: 6 }} dur={MEZCLA} />}
        {bowl.frente}
        {/* Sobre la tabla: el ingrediente entero, el cuchillo y las tiras */}
        {pasos.map((r) => (r && anim(r.i) && !poner(r.p) ? <CorteEnTabla key={r.i} id={r.p.ing!} c={r.c} desde={pos(r.c)} /> : null))}
      </g>
    )
  }

  return {
    Dibujo,
    destino: (piezas) => {
      const p = piezas[piezas.length - 1]
      if (!p) return null
      if (p.accion === 'MEZCLAR') return { x: C.x, y: C.y, size: 44, desvanece: true }
      const c = cfg(p)
      if (!c) return null
      if (poner(p)) return { ...LLEGA, forma: c.forma }
      return { ...pos(c), size: c.size }
    },
    duracion: (piezas, completo) => {
      const p = piezas[piezas.length - 1]
      if (!p) return 0
      if (p.accion === 'MEZCLAR') return MEZCLA + 300
      const c = cfg(p)
      const base = c ? finPaso(p, c) : 600
      return base + (completo && opciones.salteoFinal ? 1700 : 0)
    },
  }
}

/** El ingrediente entero en la tabla: el cuchillo lo corta y las tiras se separan; luego se desvanece. */
function CorteEnTabla({ id, c, desde }: { id: string; c: CorteCfg; desde: { x: number; y: number } }) {
  const plan = planCorte(c.tiras, c.n)
  const etapa = useEtapa([...plan.golpes, plan.enTrozos], true)
  return (
    <g>
      <Tiras id={id} x={desde.x} y={desde.y} size={c.size} n={c.tiras} cortes={etapa} sep={6} opacity={etapa > plan.golpes.length ? 0 : 1} />
      <Picar puntos={puntosCorte(desde.x, SOBRE_TABLA, c.size, c.tiras)} retraso={plan.retraso} porGolpe={plan.porGolpe} />
    </g>
  )
}

/** Los trozos aparecen sobre la tabla cuando termina el corte y saltan uno por uno al cuenco. */
function TrozosAlCuenco({ c, k0, total, anim, desde, llega, C, mezcla, salteo, retrasoMezcla }: { c: CorteCfg; k0: number; total: number; anim: boolean; desde: { x: number; y: number }; llega: { x: number; y: number; size: number } | null; C: { x: number; y: number; rx: number; ry: number }; mezcla: EstadoMezcla; salteo: boolean; retrasoMezcla: number }) {
  const plan = planCorte(c.tiras, c.n)
  // PONER: los trozos ya están (llegaron volando) y caen enseguida; CORTAR: aparecen cuando termina el cuchillo
  const etapa = useEtapa(llega ? [] : [plan.enTrozos], anim)
  const listos = llega && c.forma ? trozosAterrizados(c.forma, llega) : null
  const pp = planPoner(c.n)
  if (anim && !listos && etapa === 0) return null
  return (
    <g>
      {Array.from({ length: c.n }, (_, i) => {
        const k = k0 + i
        const a = lugar(k, C.x, C.y, C.rx, C.ry, total)
        // destino de la mezcla: el lugar de otro trozo (una permutación fija)
        const b = lugar((k * 7 + 3) % Math.max(total, k + 1), C.x, C.y, C.rx, C.ry, total)
        const x0 = desde.x - c.size * 0.4 + (c.size * 0.8 * i) / Math.max(1, c.n - 1)
        const y0 = SOBRE_TABLA - 4
        const salto = arco(x0, y0, a.x, a.y, 30)
        const l = listos?.[i % listos.length]
        return (
          <g key={i}>
            <Mezclable estado={mezcla} a={a} b={salteo ? lugar(k, C.x, C.y, C.rx, C.ry, total) : b} c={C} k={k} vueltas={salteo ? 0 : 2} salto={salteo ? 16 : 3} retraso={retrasoMezcla} dur={salteo ? 1300 : 2400}>
              {l ? (
                <Mueve anim={anim} cuadros={{ ...arco(l.x, l.y, a.x, a.y, 8), rotate: [l.rot, a.rot], scale: [l.k / c.escala, 1] }} dur={pp.cae} retraso={pp.primero + i * pp.porTrozo} ease="easeIn">
                  <Trozo dibujo={c.trozo} escala={c.escala} />
                </Mueve>
              ) : (
                <Mueve anim={anim} cuadros={{ ...salto, rotate: [0, a.rot] }} dur={540} retraso={180 + i * 130} ease="easeOut">
                  <Trozo dibujo={c.trozo} escala={c.escala} />
                </Mueve>
              )}
            </Mezclable>
          </g>
        )
      })}
    </g>
  )
}

const FRUTAS = escenaEnsalada({
  color: '#33A9C2',
  salteoFinal: false,
  cortes: {
    manzana: { trozo: T.GajoManzana, n: 4, escala: 0.9, size: 46, tiras: 4 },
    platano: { trozo: T.RodajaPlatano, n: 5, escala: 0.82, size: 50, tiras: 5 },
    naranja: { trozo: T.MediaLunaNaranja, n: 4, escala: 0.88, size: 44, tiras: 4 },
  },
})

const ENSALADA = escenaEnsalada({
  color: '#F4EAD0',
  salteoFinal: true,
  cortes: {
    lechuga: { trozo: T.TrozoLechuga, n: 6, escala: 0.92, size: 52, tiras: 4 },
    tomate: { trozo: T.GajoTomate, n: 4, escala: 0.82, size: 42, tiras: 4 },
    zanahoria: { trozo: T.RodajaZanahoria, n: 5, escala: 0.85, size: 48, tiras: 5 },
    // CORTAR PALTA: se corta en láminas en la tabla (si algún día el paso dice PONER, llegan listas: forma)
    palta: { trozo: T.LaminaPalta, n: 4, escala: 0.85, size: 42, tiras: 4, forma: 'laminas_palta' },
  },
})

// ============================================================================================
// Sándwich (visto de lado): CORTAR PAN, CORTAR POLLO, PONER LECHUGA, CORTAR TOMATE.
// Lo que se corta llega entero a la derecha de la tabla y el cuchillo lo corta allí; los trozos saltan a la pila.
// Cada capa es una franja con su alto propio, alineada al centro del pan: ninguna se mete en otra.
// ============================================================================================

const S = { x: 104, base: 124 } // centro de la pila y su base sobre la tabla
const CORTE = { x: 170, y: 118 } // donde se corta (y = superficie de la tabla)
const RESERVA = { x: 39, y: 96, k: 1.8 } // la rebanada de arriba espera aquí, de pie (vista de frente)
const BARRA = { x: CORTE.x, y: 94, size: 52 }
const PLAN_PAN = { golpes: [tiempoGolpe(250, 0, 420), tiempoGolpe(250, 1, 420)], suelta: 1500, fin: 2450 }
const PLAN_TROZOS = { golpes: [tiempoGolpe(250, 0), tiempoGolpe(250, 1)], trozos: 1250, fin: 2350 }
const PLAN_LECHUGA = { hoja: 300, capa: 1750, fin: 2100 }
const PLAN_CIERRE = { prensa: 750, fin: 1700 }
const TAM_CORTE: Record<string, number> = { pollo: 44, tomate: 40 }

/** Altura de la base de la capa i (cada capa se apoya en la de abajo). */
const alturaCapa = (capas: string[], i: number) => S.base - capas.slice(0, i).reduce((t, id) => t + (T.ALTO_CAPA[id] ?? 7), 0)

function Sandwich({ piezas, reducir, completo }: PropsEscena) {
  const nuevas = useNuevas(piezas.length)
  const anim = (i: number) => !reducir && i >= nuevas && i === piezas.length - 1
  const capas = piezas.map((p) => p.ing ?? '')
  const iPan = capas.indexOf('pan')
  const ultima = piezas.length - 1
  const retrasoCierre = anim(ultima) ? duracionPaso(capas[ultima]) : 0
  const yTope = alturaCapa(capas, capas.length)
  return (
    <g>
      {ESCENAS.sandwich.fondo}
      {iPan >= 0 && !completo && <RebanadaReservada anim={anim(iPan)} />}
      {/* La pila: cada capa en su altura; al cerrar, la mano la aprieta un poquito */}
      <Prensa activa={completo} anim={completo && !reducir} retraso={retrasoCierre + PLAN_CIERRE.prensa} y={S.base}>
        {capas.map((id, i) => {
          const y = alturaCapa(capas, i)
          if (id === 'pan') return <CapaPanCortada key={i} y={y} anim={anim(i)} />
          if (id === 'lechuga') return <CapaLechuga key={i} y={y} anim={anim(i)} />
          if (id === 'pollo' || id === 'tomate') return <CapaEnTrozos key={i} id={id} y={y} anim={anim(i)} />
          return null
        })}
        {completo && iPan >= 0 && <TapaSandwich anim={!reducir} retraso={retrasoCierre} y={yTope} />}
      </Prensa>
      {completo && !reducir && <ManoPrensa retraso={retrasoCierre + PLAN_CIERRE.prensa - 250} y={yTope - T.ALTO_CAPA.tapa - 6} />}
    </g>
  )
}

function duracionPaso(id: string) {
  if (id === 'pan') return PLAN_PAN.fin
  if (id === 'lechuga') return PLAN_LECHUGA.fin
  return PLAN_TROZOS.fin
}

/** CORTAR PAN: el cuchillo corta la barra en tres; una rebanada se acuesta como base de la pila. */
function CapaPanCortada({ y, anim }: { y: number; anim: boolean }) {
  const etapa = useEtapa([...PLAN_PAN.golpes, PLAN_PAN.suelta], anim)
  const cortada = etapa >= 3
  return (
    <g>
      {anim && (
        <>
          <Tiras id="pan" x={BARRA.x} y={BARRA.y} size={BARRA.size} n={3} cortes={etapa} sep={7} opacity={cortada ? 0 : 1} />
          <Picar puntos={puntosCorte(BARRA.x, CORTE.y, BARRA.size, 3)} retraso={250} porGolpe={420} alto={30} />
        </>
      )}
      {/* la rebanada salta a la pila y allí se acuesta: es la base del sándwich */}
      {anim && cortada && (
        <Mueve anim cuadros={{ ...arco(BARRA.x - 10, BARRA.y, S.x, y - 26, 30), scale: [1.3, 1.6], opacity: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0] }} dur={560} ease="easeInOut">
          <g>{T.RebanadaPan}</g>
        </Mueve>
      )}
      {(!anim || cortada) && (
        <Mueve anim={anim} cuadros={{ x: [S.x, S.x, S.x], y: [y - 12, y + 1, y], scaleY: [0.3, 1.08, 1], opacity: [0, 1, 1] }} dur={320} retraso={480} ease="easeOut">
          <T.PanLado />
        </Mueve>
      )}
    </g>
  )
}

/** La otra rebanada se acuesta a la izquierda y espera: al final tapa el sándwich. */
function RebanadaReservada({ anim }: { anim: boolean }) {
  const etapa = useEtapa([PLAN_PAN.suelta], anim)
  if (anim && etapa === 0) return null
  return (
    <Mueve anim={anim} cuadros={{ ...arco(BARRA.x + 8, BARRA.y, RESERVA.x, RESERVA.y, 40), rotate: [0, -360], scale: [1.3, RESERVA.k] }} dur={820} retraso={260} ease="easeInOut">
      <g>
        <Sombra x={0} y={14} rx={12} ry={2.2} o={0.14} />
        {T.RebanadaPan}
      </g>
    </Mueve>
  )
}

/** CORTAR POLLO o TOMATE: llega entero, el cuchillo lo corta y los trozos saltan uno por uno a su capa. */
function CapaEnTrozos({ id, y, anim }: { id: 'pollo' | 'tomate'; y: number; anim: boolean }) {
  const etapa = useEtapa([...PLAN_TROZOS.golpes, PLAN_TROZOS.trozos], anim)
  const size = TAM_CORTE[id]
  const trozo = id === 'pollo' ? T.PolloLado : T.TomateLado
  const listos = !anim || etapa >= 3
  return (
    <g>
      {anim && (
        <>
          <Tiras id={id} x={CORTE.x} y={CORTE.y - size * 0.42} size={size} n={3} cortes={etapa} sep={6} opacity={etapa >= 3 ? 0 : 1} />
          <Picar puntos={puntosCorte(CORTE.x, CORTE.y, size, 3)} retraso={250} />
        </>
      )}
      {listos &&
        [-1, 1, 0].map((lado, i) => (
          <Mueve key={i} anim={anim} cuadros={{ ...arco(CORTE.x + lado * 11, CORTE.y - 2, S.x + lado * 23, y, 26, 8), rotate: [lado * 25, 0] }} dur={520} retraso={i * 150} ease="easeOut">
            <g>{trozo}</g>
          </Mueve>
        ))}
    </g>
  )
}

/** PONER LECHUGA: se saca una hoja de la planta y cae meciéndose sobre la pila (no se corta). */
function CapaLechuga({ y, anim }: { y: number; anim: boolean }) {
  const etapa = useEtapa([PLAN_LECHUGA.hoja, PLAN_LECHUGA.capa], anim)
  const enCapa = !anim || etapa >= 2
  const planta = { x: CORTE.x, y: 94 }
  return (
    <g>
      {anim && (
        <motion.g initial={{ opacity: 1, x: 0 }} animate={{ opacity: etapa >= 1 ? [1, 1, 0] : 1, x: etapa >= 1 ? [0, 0, 20] : 0 }} transition={{ duration: ms(1500) / 1000, times: [0, 0.75, 1] }}>
          <Noto id="lechuga" x={planta.x} y={planta.y} size={48} />
        </motion.g>
      )}
      {anim && etapa === 1 && (
        <Mueve
          anim
          cuadros={{
            x: [planta.x - 4, planta.x - 6, planta.x - 22, planta.x - 44, S.x + 18, S.x - 6, S.x],
            y: [planta.y - 8, planta.y - 34, planta.y - 30, y - 36, y - 24, y - 10, y - 4],
            rotate: [0, -10, 14, -12, 10, -4, 0],
            scale: [0.6, 1.3, 1.5, 1.6, 1.7, 1.8, 1.8],
          }}
          dur={1400}
          ease="easeInOut"
        >
          <g>{T.TrozoLechuga}</g>
        </Mueve>
      )}
      {enCapa && (
        <motion.g initial={anim ? { opacity: 0, scaleY: 1.4 } : false} animate={{ opacity: 1, scaleY: 1 }} transition={{ duration: 0.25 }} style={{ transformBox: 'fill-box', transformOrigin: 'bottom' }}>
          <g transform={`translate(${S.x} ${y})`}>
            <T.LechugaLado />
          </g>
        </motion.g>
      )}
    </g>
  )
}

/** Al final, la rebanada guardada se levanta, se da vuelta en el aire y tapa el sándwich. */
function TapaSandwich({ anim, retraso, y }: { anim: boolean; retraso: number; y: number }) {
  // la rebanada que esperaba de pie vuela sobre la pila y se acuesta encima: la tapa
  return (
    <g>
      {anim && (
        <Mueve anim cuadros={{ ...arco(RESERVA.x, RESERVA.y, S.x, y - 30, 34), scale: [RESERVA.k, 1.6], opacity: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0] }} dur={PLAN_CIERRE.prensa - 200} retraso={retraso} ease="easeInOut">
          <g>{T.RebanadaPan}</g>
        </Mueve>
      )}
      <Mueve anim={anim} cuadros={{ x: [S.x, S.x, S.x], y: [y - 14, y + 1, y], scaleY: [0.3, 1.08, 1], opacity: [0, 1, 1] }} dur={320} retraso={retraso + PLAN_CIERRE.prensa - 300} ease="easeOut">
        <T.PanLado tapa />
      </Mueve>
    </g>
  )
}

/** Aplasta suavemente la pila cuando la mano la presiona. */
function Prensa({ activa, anim, retraso, y, children }: { activa: boolean; anim: boolean; retraso: number; y: number; children: ReactNode }) {
  return (
    <motion.g
      initial={false}
      animate={activa && anim ? { scaleY: [1, 1, 0.92, 1.02, 1] } : { scaleY: 1 }}
      transition={{ duration: 0.7, delay: ms(retraso) / 1000, times: [0, 0.2, 0.45, 0.75, 1] }}
      style={{ transformOrigin: `${S.x}px ${y}px` }}
    >
      {children}
    </motion.g>
  )
}

/** La mano con la palma hacia abajo baja, aprieta el sándwich y se va. */
function ManoPrensa({ retraso, y }: { retraso: number; y: number }) {
  return (
    <motion.g initial={{ opacity: 0, x: S.x, y: y - 40 }} animate={{ opacity: [0, 1, 1, 1, 0], x: S.x, y: [y - 40, y - 26, y - 2, y - 4, y - 46] }} transition={{ duration: 1.1, delay: ms(retraso) / 1000, times: [0, 0.2, 0.5, 0.7, 1] }}>
      <ManoPalmaNoto />
    </motion.g>
  )
}

const SANDWICH: EscenaCocina = {
  Dibujo: Sandwich,
  destino: (piezas) => {
    const p = piezas[piezas.length - 1]
    if (!p?.ing) return null
    if (p.ing === 'pan') return { x: BARRA.x, y: BARRA.y, size: BARRA.size }
    if (p.ing === 'lechuga') return { x: CORTE.x, y: 94, size: 48 }
    const size = TAM_CORTE[p.ing] ?? 42
    return { x: CORTE.x, y: CORTE.y - size * 0.42, size }
  },
  duracion: (piezas, completo) => {
    const p = piezas[piezas.length - 1]
    return (p?.ing ? duracionPaso(p.ing) : 600) + (completo ? PLAN_CIERRE.fin + 400 : 0)
  },
}

// ============================================================================================
// Arroz con pollo: se sirve el arroz, se pone el pollo, se ponen los daditos de zanahoria y se mezcla
// ============================================================================================

const MONTE = { x: 100, y: 120, w: 84 } // base del montículo de arroz
const SOBRE_ARROZ = { x: 98, y: 106, rx: 30, ry: 8 }
const TAZON = { x: 66, y: 56, size: 44 }
const POLLO = { desde: { x: 138, y: 46 }, hasta: { x: 136, y: 100 }, size: 44 }
// CORTAR ZANAHORIA: se corta en una tablita detrás del plato (arriba a la derecha) y los daditos saltan al arroz
const TABLITA = { x: 182, y: 76, w: 50 }
const ZANAHORIA = { x: TABLITA.x, y: TABLITA.y - 10 - 36 * 0.42, size: 36 }
// Los daditos caen en la parte izquierda del arroz, donde no está el pollo; la cuchara gira ahí mismo
const ZONA_DADOS = { x: 90, y: 102, rx: 21, ry: 6.5 }
const PLAN_ARROZ = { inclina: 300, cae: 650, fin: 2200 }
const PLAN_POLLO = 1600
const PLAN_ZANAHORIA = { golpes: [0, 1, 2, 3].map((i) => tiempoGolpe(200, i, 300)), dados: 1650, fin: 2500 }
// PONER ZANAHORIA (así está en la receta): los daditos llegan listos sobre el arroz y llueven encima
const LLEGA_DADOS = { x: SOBRE_ARROZ.x + 4, y: SOBRE_ARROZ.y - 40, size: 46 }
const PLAN_DADOS = { porDado: 45, cae: 460, fin: 11 * 45 + 460 + 300 }
const MEZCLA_ARROZ = 3100

function Arroz({ piezas, reducir, completo }: PropsEscena) {
  const nuevas = useNuevas(piezas.length)
  const anim = (i: number) => !reducir && i >= nuevas && i === piezas.length - 1
  const iMezcla = piezas.findIndex((p) => p.accion === 'MEZCLAR')
  const mezcla: EstadoMezcla = iMezcla < 0 ? 'no' : anim(iMezcla) ? 'anim' : 'hecho'
  const idx = (id: string) => piezas.findIndex((p) => p.ing === id)
  const iArroz = idx('arroz')
  const iPollo = idx('pollo')
  const iZan = idx('zanahoria')
  const zanPuesta = iZan >= 0 && piezas[iZan].accion !== 'CORTAR'
  // La tablita se ve mientras se cocina; con el plato terminado se retira
  const conTablita = !completo || (iZan >= 0 && anim(iZan) && !zanPuesta)
  return (
    <g>
      {ESCENAS.arroz_con_pollo.fondo}
      <Aparece ver={conTablita} dur={400}>
        <TablaCortar {...TABLITA} />
      </Aparece>
      {iArroz >= 0 && <ArrozServido anim={anim(iArroz)} mezcla={mezcla} />}
      {/* El pollo se pone antes que la zanahoria: los daditos van encima del arroz, al lado del pollo, nunca debajo */}
      {iPollo >= 0 && <PolloAlPlato anim={anim(iPollo)} mezcla={mezcla} />}
      {iZan >= 0 && <DadosZanahoria anim={anim(iZan)} mezcla={mezcla} poner={zanPuesta} />}
      {mezcla === 'anim' && <CucharaGira c={{ x: ZONA_DADOS.x, y: ZONA_DADOS.y + 4, rx: 18, ry: 4.5 }} dur={MEZCLA_ARROZ} vueltas={3} />}
    </g>
  )
}

/** Montículo de arroz cocido (blanco, o verde cuando ya está mezclado, como el arroz con pollo peruano). */
function Monticulo({ verde }: { verde: number }) {
  const w = MONTE.w / 2
  const domo = `M${-w} 0C${-w + 2} -16 ${-w * 0.45} -30 0 -30S${w - 2} -16 ${w} 0C${w / 2} 6 ${-w / 2} 6 ${-w} 0Z`
  const granos = Array.from({ length: 34 }, (_, i) => {
    const a = lugar(i, 0, -12, w * 0.8, 14, 34)
    return <ellipse key={i} cx={a.x} cy={a.y} rx="2.4" ry="1.2" fill="#FFFFFF" stroke="#D9CFB4" strokeWidth=".7" transform={`rotate(${a.rot} ${a.x} ${a.y})`} />
  })
  return (
    <g>
      <ellipse cx="0" cy="2" rx={w + 2} ry="6" fill="#000" opacity=".12" />
      <path d={domo} fill="#FFFCF2" stroke="#CFC3A3" strokeWidth="1.4" />
      <motion.path d={domo} fill="#B5D98A" stroke="#7FAF55" strokeWidth="1.4" initial={false} animate={{ opacity: verde }} transition={{ duration: ms(2200) / 1000, delay: 0.4 }} />
      <path d={`M${-w} 0C${-w / 2} 6 ${w / 2} 6 ${w} 0C${w * 0.6} -6 ${-w * 0.6} -6 ${-w} 0Z`} fill="#000" opacity=".07" />
      <path d={`M${-w * 0.5} -18C${-w * 0.3} -26 ${-w * 0.05} -27 ${w * 0.1} -26`} fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".9" />
      {granos}
    </g>
  )
}

function ArrozServido({ anim, mezcla }: { anim: boolean; mezcla: EstadoMezcla }) {
  const etapa = useEtapa([PLAN_ARROZ.inclina, PLAN_ARROZ.cae], anim)
  const verde = mezcla === 'no' ? 0 : 0.75
  return (
    <g>
      {/* el montículo crece mientras cae el arroz; al mezclar se mece y se ensancha */}
      <motion.g
        initial={anim ? { scaleY: 0, scaleX: 0.4, opacity: 0 } : false}
        animate={
          mezcla === 'anim'
            ? { scaleX: [1, 1.1, 0.95, 1.08, 0.97, 1.04], scaleY: [1, 0.86, 1.04, 0.9, 1, 0.95], opacity: 1 }
            : { scaleX: mezcla === 'hecho' ? 1.04 : 1, scaleY: mezcla === 'hecho' ? 0.95 : etapa >= 2 || !anim ? 1 : 0, opacity: etapa >= 2 || !anim ? 1 : 0 }
        }
        transition={mezcla === 'anim' ? { duration: ms(MEZCLA_ARROZ) / 1000, delay: 0.3 } : { duration: ms(900) / 1000, ease: 'easeOut' }}
        style={{ transformOrigin: `${MONTE.x}px ${MONTE.y}px` }}
      >
        <g transform={`translate(${MONTE.x} ${MONTE.y})`}>
          <Monticulo verde={verde} />
        </g>
      </motion.g>
      {/* el tazón se inclina y vuelve */}
      {anim && (
        <Mueve
          anim
          cuadros={{ x: [TAZON.x, TAZON.x, TAZON.x + 10, TAZON.x + 10, TAZON.x - 6], y: [TAZON.y, TAZON.y, TAZON.y + 6, TAZON.y + 6, TAZON.y - 26], rotate: [0, 0, 118, 118, 0], opacity: [1, 1, 1, 1, 0] }}
          times={[0, 0.14, 0.32, 0.75, 1]}
          dur={PLAN_ARROZ.fin}
        >
          <Noto id="arroz" size={TAZON.size} />
        </Mueve>
      )}
      {/* granos cayendo del borde del tazón */}
      {anim &&
        etapa >= 2 &&
        Array.from({ length: 22 }, (_, i) => {
          const a = lugar(i, MONTE.x, MONTE.y - 16, 28, 9, 22)
          const x0 = TAZON.x + 22 + ((i * 5) % 9) - 4
          return (
            <Mueve key={i} anim cuadros={{ x: [x0, (x0 + a.x) / 2, a.x], y: [TAZON.y + 16, TAZON.y + 30, a.y], opacity: [0, 1, 0] }} dur={460} retraso={i * 38} ease="easeIn">
              <ellipse rx="2.3" ry="1.2" fill="#fff" stroke="#C9D2D8" strokeWidth=".6" />
            </Mueve>
          )
        })}
      {/* al mezclar, unos granos saltan */}
      {mezcla === 'anim' &&
        Array.from({ length: 10 }, (_, i) => {
          const a = lugar(i, ZONA_DADOS.x, ZONA_DADOS.y + 2, 18, 5, 10)
          return (
            <Mueve key={i} anim cuadros={{ x: [a.x, a.x + (i % 2 ? 6 : -6)], y: [a.y, a.y - 12, a.y], opacity: [0, 1, 0] }} dur={500} retraso={400 + i * 230}>
              <ellipse rx="2.2" ry="1.1" fill="#fff" stroke="#C9D2D8" strokeWidth=".6" />
            </Mueve>
          )
        })}
    </g>
  )
}

/** La mano toma el pollo por el hueso y lo deja sobre el arroz. */
function PolloAlPlato({ anim, mezcla }: { anim: boolean; mezcla: EstadoMezcla }) {
  const { desde, hasta, size } = POLLO
  const dx = hasta.x - desde.x
  const dy = hasta.y - desde.y
  const hueso = { x: -size * 0.32, y: -size * 0.34 }
  return (
    <g>
      <motion.g
        initial={false}
        animate={mezcla === 'anim' ? { rotate: [0, -8, 6, -6, 4, 0], x: [0, -3, 3, -2, 0] } : { rotate: 0 }}
        transition={{ duration: ms(MEZCLA_ARROZ) / 1000, delay: 0.3 }}
        style={{ transformOrigin: `${hasta.x}px ${hasta.y + 10}px` }}
      >
        <Mueve anim={anim} cuadros={{ x: [desde.x, desde.x, hasta.x, hasta.x], y: [desde.y, desde.y, hasta.y, hasta.y], scaleY: [1, 1, 0.9, 1] }} times={[0, 0.15, 0.6, 0.75]} dur={PLAN_POLLO}>
          <Noto id="pollo" size={size} rot={-12} />
        </Mueve>
      </motion.g>
      {anim && (
        <motion.g
          initial={{ opacity: 0, x: desde.x + hueso.x, y: desde.y + hueso.y - 10 }}
          animate={{
            opacity: [0, 1, 1, 1, 0],
            x: [desde.x + hueso.x, desde.x + hueso.x, desde.x + hueso.x + dx, desde.x + hueso.x + dx, desde.x + hueso.x + dx + 6],
            y: [desde.y + hueso.y - 10, desde.y + hueso.y, desde.y + hueso.y + dy, desde.y + hueso.y + dy, desde.y + hueso.y + dy - 40],
          }}
          transition={{ duration: ms(PLAN_POLLO) / 1000, times: [0, 0.15, 0.6, 0.72, 1], ease: 'easeInOut' }}
        >
          <ManoPinzaNoto escala={0.32} />
        </motion.g>
      )}
    </g>
  )
}

/**
 * PONER: los daditos de zanahoria llegan juntos sobre el arroz y caen repartidos.
 * CORTAR (si algún día la receta lo pide): la zanahoria se pica al borde del plato y los daditos caen.
 */
function DadosZanahoria({ anim, mezcla, poner }: { anim: boolean; mezcla: EstadoMezcla; poner: boolean }) {
  const etapa = useEtapa(poner ? [] : [...PLAN_ZANAHORIA.golpes, PLAN_ZANAHORIA.dados], anim)
  const listos = !anim || poner || etapa >= 5
  const llegados = poner ? trozosAterrizados('dados_zanahoria', LLEGA_DADOS) : null
  const C = ZONA_DADOS
  return (
    <g>
      {anim && !poner && (
        <>
          <Tiras id="zanahoria" x={ZANAHORIA.x} y={ZANAHORIA.y} size={ZANAHORIA.size} n={5} cortes={etapa} sep={4} opacity={etapa >= 5 ? 0 : 1} />
          <Picar puntos={puntosCorte(ZANAHORIA.x, TABLITA.y - 10, ZANAHORIA.size, 5)} retraso={200} porGolpe={300} alto={22} escala={0.32} />
        </>
      )}
      {listos &&
        Array.from({ length: 12 }, (_, i) => {
          const a = lugar(i, C.x, C.y, C.rx, C.ry, 12)
          const b = lugar((i * 5 + 4) % 12, C.x, C.y + 1, C.rx, C.ry, 12)
          const x0 = ZANAHORIA.x - 12 + (i % 5) * 6
          const l = llegados?.[i]
          const s = l ? arco(l.x, l.y, a.x, a.y, 6, 8) : arco(x0, TABLITA.y - 12, a.x, a.y, 26, 8)
          return (
            <Mezclable key={i} estado={mezcla} a={a} b={b} c={C} k={i} vueltas={3} salto={5} dur={MEZCLA_ARROZ - 300}>
              <Mueve
                anim={anim}
                cuadros={l ? { ...s, rotate: [l.rot, a.rot * 3], scale: [l.k, 1] } : { ...s, rotate: [0, a.rot * 3] }}
                dur={l ? PLAN_DADOS.cae : 480}
                retraso={l ? 80 + i * PLAN_DADOS.porDado : i * 55}
                ease={l ? 'easeIn' : 'easeOut'}
              >
                <g>{T.DadoZanahoria}</g>
              </Mueve>
            </Mezclable>
          )
        })}
    </g>
  )
}

const ARROZ: EscenaCocina = {
  Dibujo: Arroz,
  destino: (piezas) => {
    const p = piezas[piezas.length - 1]
    if (!p) return null
    if (p.accion === 'MEZCLAR') return { x: SOBRE_ARROZ.x, y: SOBRE_ARROZ.y, size: 44, desvanece: true }
    if (p.ing === 'arroz') return { x: TAZON.x, y: TAZON.y, size: TAZON.size }
    if (p.ing === 'pollo') return { ...POLLO.desde, size: POLLO.size }
    if (p.ing === 'zanahoria') return p.accion === 'CORTAR' ? { x: ZANAHORIA.x, y: ZANAHORIA.y, size: ZANAHORIA.size } : { ...LLEGA_DADOS, forma: 'dados_zanahoria' }
    return null
  },
  duracion: (piezas) => {
    const p = piezas[piezas.length - 1]
    if (!p) return 0
    if (p.accion === 'MEZCLAR') return MEZCLA_ARROZ + 300
    if (p.ing === 'zanahoria') return p.accion === 'CORTAR' ? PLAN_ZANAHORIA.fin : PLAN_DADOS.fin
    return p.ing === 'arroz' ? PLAN_ARROZ.fin : PLAN_POLLO
  },
}

// ============================================================================================
// Desayuno: CORTAR PAN, CORTAR QUESO, PONER HUEVO, PONER LECHE.
// El pan y el queso se cortan en una tabla sobre la bandeja; el huevo frito llega en su sartén y la leche en
// una jarrita. Cada cosa tiene su lugar propio: nada queda encima de otra cosa que no corresponde.
// ============================================================================================

const TABLA_D = { x: 38, y: 101, w: 56 } // tabla de picar, a la izquierda de la bandeja
const SOBRE_TABLA_D = TABLA_D.y - 10
const PLATITO = { x: 98, y: 104 } // las dos rebanadas de pan
const PLATO_HUEVO = { x: 152, y: 102 } // el huevo frito
const VASO = { x: 190, y: 104 }
const JARRA = { x: 206, y: 40 }
const BARRA_D = { x: TABLA_D.x, y: SOBRE_TABLA_D - 46 * 0.42, size: 46 }
const QUESO = { x: TABLA_D.x, y: SOBRE_TABLA_D - 38 * 0.42, size: 38 }
const SARTEN_LLEGA = { x: PLATO_HUEVO.x - 6, y: 60, size: 48 } // a la izquierda del vaso: al inclinarse no lo tapa
const HUEVO_EN_PLATO = { x: PLATO_HUEVO.x, y: PLATO_HUEVO.y - 3, k: 1 }
const PLAN_PAN_D = { golpes: [tiempoGolpe(250, 0, 420), tiempoGolpe(250, 1, 420)], rebanadas: 1450, fin: 2300 }
const PLAN_QUESO = { golpes: [tiempoGolpe(250, 0), tiempoGolpe(250, 1)], laminas: 1250, fin: 2150 }
const PLAN_HUEVO = { inclina: 260, desliza: 700, fin: 1900 }
const PLAN_LECHE = { jarra: 250, vierte: 800, fin: 2900 }
// Las dos rebanadas, una al lado de la otra sin taparse (cada una mide unas 25 de ancho)
const REBANADAS = [
  { x: PLATITO.x - 14, y: PLATITO.y - 14, rot: -4 },
  { x: PLATITO.x + 14, y: PLATITO.y - 14, rot: 4 },
]

function Platito({ x, y, rx, ry }: { x: number; y: number; rx: number; ry: number }) {
  return (
    <g>
      <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="#fff" {...sw} strokeWidth={2.4} />
      <ellipse cx={x} cy={y} rx={rx * 0.7} ry={ry * 0.6} fill="#EEF3F7" />
    </g>
  )
}

function Desayuno({ piezas, reducir, completo }: PropsEscena) {
  const nuevas = useNuevas(piezas.length)
  const anim = (i: number) => !reducir && i >= nuevas && i === piezas.length - 1
  const idx = (id: string) => piezas.findIndex((p) => p.ing === id)
  const [iPan, iQueso, iHuevo, iLeche] = ['pan', 'queso', 'huevo', 'leche'].map(idx)
  const ultima = piezas[piezas.length - 1]
  const ultimaAnim = anim(piezas.length - 1)
  // La tabla se usa para cortar; con el desayuno servido se retira y todo queda al centro
  const conTabla = !completo || (ultimaAnim && ultima?.accion === 'CORTAR')
  const centrar = completo && !ultimaAnim
  return (
    <g>
      {ESCENAS.desayuno.fondo}
      <g transform={centrar ? 'translate(-26 0)' : undefined}>
        <Aparece ver={conTabla} dur={400}>
          <TablaCortar {...TABLA_D} />
        </Aparece>
        {/* Los platitos y el vaso esperan vacíos: así se ve dónde va cada cosa */}
        <Platito x={PLATITO.x} y={PLATITO.y} rx={30} ry={8} />
        <Platito x={PLATO_HUEVO.x} y={PLATO_HUEVO.y} rx={20} ry={6} />
        {iPan >= 0 && <PanCortado anim={anim(iPan)} />}
        {iQueso >= 0 && <QuesoCortado anim={anim(iQueso)} />}
        {iHuevo >= 0 && <HuevoServido anim={anim(iHuevo)} />}
        <LecheServida esta={iLeche >= 0} anim={iLeche >= 0 && anim(iLeche)} />
      </g>
    </g>
  )
}

/** CORTAR PAN: el cuchillo corta la barra en la tabla y dos rebanadas saltan al platito. */
function PanCortado({ anim }: { anim: boolean }) {
  const etapa = useEtapa([...PLAN_PAN_D.golpes, PLAN_PAN_D.rebanadas], anim)
  const b = BARRA_D
  const listas = !anim || etapa >= 3
  return (
    <g>
      {anim && (
        <>
          <Tiras id="pan" x={b.x} y={b.y} size={b.size} n={3} cortes={etapa} sep={7} opacity={etapa >= 3 ? 0 : 1} />
          <Picar puntos={puntosCorte(b.x, SOBRE_TABLA_D, b.size, 3)} retraso={250} porGolpe={420} alto={28} />
        </>
      )}
      {listas &&
        REBANADAS.map((r, i) => (
          <Mueve key={i} anim={anim} cuadros={{ ...arco(b.x - 8 + i * 16, b.y + 4, r.x, r.y, 24, 8), rotate: [0, r.rot], scale: [0.9, 1.05] }} dur={560} retraso={i * 160} ease="easeOut">
            <g>{T.RebanadaPan}</g>
          </Mueve>
        ))}
    </g>
  )
}

/** CORTAR QUESO: el queso se corta en láminas en la tabla y cada lámina cae sobre una rebanada. */
function QuesoCortado({ anim }: { anim: boolean }) {
  const etapa = useEtapa([...PLAN_QUESO.golpes, PLAN_QUESO.laminas], anim)
  const listas = !anim || etapa >= 3
  return (
    <g>
      {anim && (
        <>
          <Tiras id="queso" x={QUESO.x} y={QUESO.y} size={QUESO.size} n={3} cortes={etapa} sep={6} opacity={etapa >= 3 ? 0 : 1} />
          <Picar puntos={puntosCorte(QUESO.x, SOBRE_TABLA_D, QUESO.size, 3)} retraso={250} />
        </>
      )}
      {listas &&
        REBANADAS.map((r, i) => (
          <Mueve key={i} anim={anim} cuadros={{ ...arco(QUESO.x + (i ? 6 : -6), QUESO.y, r.x, r.y + 1, 22, 8), rotate: [0, r.rot], scale: [0.7, 0.72] }} dur={520} retraso={i * 160} ease="easeOut">
            <g>{T.LaminaQueso}</g>
          </Mueve>
        ))}
    </g>
  )
}

/** PONER HUEVO: llega la sartén con el huevo frito, se inclina y el huevo resbala al platito. */
function HuevoServido({ anim }: { anim: boolean }) {
  const d = SARTEN_LLEGA
  const enSarten = enMesa(d, HUEVO_EN_SARTEN.x, HUEVO_EN_SARTEN.y)
  const k0 = (HUEVO_EN_SARTEN.k * d.size) / 120
  const lado = (d.size * 112) / 120
  const h = HUEVO_EN_PLATO
  const t = PLAN_HUEVO
  return (
    <g>
      {anim && (
        <Mueve
          anim
          cuadros={{ x: [d.x, d.x, d.x - 4, d.x - 4, d.x - 10], y: [d.y, d.y, d.y + 10, d.y + 10, d.y - 26], rotate: [0, 0, -32, -32, 0], opacity: [1, 1, 1, 1, 0] }}
          times={[0, t.inclina / t.fin, (t.inclina + 300) / t.fin, (t.desliza + 450) / t.fin, 1]}
          dur={t.fin}
        >
          <image href={URL_SARTEN} x={-lado / 2} y={-lado / 2} width={lado} height={lado} />
        </Mueve>
      )}
      <Mueve
        anim={anim}
        cuadros={{
          x: [enSarten.x, enSarten.x, h.x - 3, h.x, h.x],
          y: [enSarten.y, enSarten.y + 2, h.y + 1, h.y, h.y],
          scaleX: [k0, k0, h.k * 1.15, h.k * 0.95, h.k],
          scaleY: [k0, k0, h.k * 0.85, h.k * 1.06, h.k],
          rotate: [0, -10, -4, 2, 0],
        }}
        times={[0, 0.25, 0.7, 0.85, 1]}
        dur={t.desliza + 500}
        retraso={t.inclina}
        ease="easeInOut"
      >
        <g>{T.HuevoFrito}</g>
      </Mueve>
    </g>
  )
}

function LecheServida({ esta, anim }: { esta: boolean; anim: boolean }) {
  const etapa = useEtapa([PLAN_LECHE.jarra, PLAN_LECHE.vierte], anim)
  const { x, y } = VASO
  const alto = 30
  const lleno = esta ? (anim ? (etapa >= 2 ? 1 : 0) : 1) : 0
  const vaso = `M${x - 11} ${y - alto}h22l-2.5 ${alto}h-17Z`
  return (
    <g>
      <Sombra x={x} y={y + 2} rx={11} o={0.12} />
      <clipPath id="pc-vaso">
        <path d={vaso} />
      </clipPath>
      <path d={vaso} fill="#EAF6FF" opacity=".75" />
      {/* la leche sube */}
      <g clipPath="url(#pc-vaso)">
        <motion.rect x={x - 12} width="24" height={alto} fill="#FFFFFF" initial={false} animate={{ y: y - alto * 0.86 * lleno + (lleno ? 0 : 2) }} transition={{ duration: anim ? ms(1500) / 1000 : 0, delay: anim ? 0.15 : 0, ease: 'easeOut' }} />
        <motion.ellipse cx={x} rx="11" ry="2.4" fill="#F2F6F8" initial={false} animate={{ cy: y - alto * 0.86 * lleno + 0.5, opacity: lleno }} transition={{ duration: anim ? ms(1500) / 1000 : 0, delay: anim ? 0.15 : 0, ease: 'easeOut' }} />
      </g>
      <path d={vaso} fill="none" stroke="#7FB8E0" strokeWidth="2" strokeLinejoin="round" />
      <path d={`M${x - 7} ${y - alto + 4}l1.4 ${alto - 8}`} stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity=".9" />
      {/* PONER LECHE: llega la jarrita, se inclina y sirve la leche en el vaso */}
      {anim && (
        <>
          <Mueve
            anim
            cuadros={{ x: [JARRA.x, JARRA.x, JARRA.x - 8, JARRA.x - 8, JARRA.x], y: [JARRA.y, JARRA.y, JARRA.y + 4, JARRA.y + 4, JARRA.y - 14], rotate: [0, 0, -62, -62, 0], opacity: [1, 1, 1, 1, 0] }}
            times={[0, 0.1, 0.28, 0.78, 1]}
            dur={PLAN_LECHE.fin}
          >
            <g>{T.Jarra}</g>
          </Mueve>
          {etapa >= 2 && (
            <motion.rect
              x={x - 1.6}
              width="3.6"
              rx="1.8"
              fill="#fff"
              stroke="#DDE6EC"
              strokeWidth=".6"
              initial={{ y: JARRA.y + 2, height: 0 }}
              animate={{ y: [JARRA.y + 2, JARRA.y + 2, y - 4], height: [0, y - JARRA.y - 6, 0] }}
              transition={{ duration: ms(1500) / 1000, times: [0, 0.2, 1] }}
            />
          )}
        </>
      )}
    </g>
  )
}

const DESAYUNO: EscenaCocina = {
  Dibujo: Desayuno,
  destino: (piezas) => {
    const p = piezas[piezas.length - 1]
    if (p?.ing === 'pan') return { x: BARRA_D.x, y: BARRA_D.y, size: BARRA_D.size }
    if (p?.ing === 'queso') return { x: QUESO.x, y: QUESO.y, size: QUESO.size }
    if (p?.ing === 'huevo') return { ...SARTEN_LLEGA, forma: 'sarten_huevo' }
    if (p?.ing === 'leche') return { x: JARRA.x, y: JARRA.y, size: 34, forma: 'jarra_leche' }
    return null
  },
  duracion: (piezas) => {
    const id = piezas[piezas.length - 1]?.ing
    return id === 'pan' ? PLAN_PAN_D.fin : id === 'queso' ? PLAN_QUESO.fin : id === 'huevo' ? PLAN_HUEVO.fin : id === 'leche' ? PLAN_LECHE.fin : 600
  },
}

// ============================================================================================
// Modo "Yo pido": una mesa de madera donde se va poniendo cada cosa que el jugador elige
// ============================================================================================

const SITIOS_MESA = (n: number) => {
  const cuantos = Math.max(4, n)
  return Array.from({ length: cuantos }, (_, i) => ({ x: 26 + (168 * (i + 0.5)) / cuantos, y: 86 }))
}
/** Tamaño de cada cosa en la mesa del pedido: nunca más ancho que su lugar, para que no se tapen entre sí. */
const tamPedido = (n: number) => Math.min(44, (168 / Math.max(4, n)) * 0.9)

function MesaPedido({ piezas, reducir }: PropsEscena) {
  const nuevas = useNuevas(piezas.length)
  const sitios = SITIOS_MESA(piezas.length)
  const TAM_PEDIDO = tamPedido(piezas.length)
  return (
    <g>
      {/* patas */}
      <rect x="22" y="128" width="12" height="38" rx="3" fill="#B3763A" {...sw} />
      <rect x="186" y="128" width="12" height="38" rx="3" fill="#B3763A" {...sw} />
      <Sombra x={110} y={164} rx={96} ry={5} o={0.1} />
      {/* tablero en perspectiva y su canto */}
      <path d="M6 116H214V132H6Z" fill="#C98B4B" {...sw} />
      <path d="M24 70H196L214 116H6Z" fill="#E3B16F" {...sw} />
      <path d="M40 82H180M30 98H190" stroke="#D29A55" strokeWidth="2.4" strokeLinecap="round" opacity=".8" />
      <path d="M8 120H212" stroke="#E3B16F" strokeWidth="2.4" strokeLinecap="round" opacity=".7" />
      {/* un mantelito por lugar: se ve dónde va lo siguiente */}
      {sitios.map((s, i) => (
        <ellipse key={i} cx={s.x} cy={s.y + 16} rx={TAM_PEDIDO * 0.42} ry="6" fill="#fff" opacity={i < piezas.length ? 0.55 : 0.3} />
      ))}
      {piezas.map((p, i) => {
        if (!p.ing) return null
        const s = sitios[i]
        const anim = !reducir && i >= nuevas
        return (
          <g key={i}>
            <Mueve anim={anim} cuadros={{ x: [s.x, s.x, s.x, s.x], y: [s.y - 22, s.y, s.y - 4, s.y], scaleX: [1, 1.14, 0.96, 1], scaleY: [1, 0.84, 1.05, 1] }} times={[0, 0.4, 0.7, 1]} dur={620} ease="easeOut">
              <Noto id={p.ing} size={TAM_PEDIDO} />
            </Mueve>
          </g>
        )
      })}
    </g>
  )
}

export const MESA_PEDIDO: EscenaCocina = {
  Dibujo: MesaPedido,
  destino: (piezas) => {
    const p = piezas[piezas.length - 1]
    if (!p?.ing) return null
    const s = SITIOS_MESA(piezas.length)[piezas.length - 1]
    return { x: s.x, y: s.y - 22, size: tamPedido(piezas.length) }
  },
  duracion: () => 700,
}

const iconos: Record<string, { img: string }> = catalogo.ingredientes
const posicionGenerica = (i: number, n: number) => ({
  x: 110 + (i - (n - 1) / 2) * Math.min(39, 148 / n),
  y: 105,
  size: Math.min(38, 160 / n),
})

export const ESCENA_GENERICA: EscenaCocina = {
  Dibujo: ({ piezas }) => {
    const ingredientes = piezas.flatMap((p) => p.ing ? [p.ing] : [])
    return (
      <g>
        <ellipse cx={110} cy={110} rx={96} ry={31} fill="#fff" {...sw} />
        <ellipse cx={110} cy={109} rx={81} ry={22} fill="var(--c-fondo2)" />
        {ingredientes.map((ing, i) => (
          <Noto key={i} href={URL_NOTO[ing] ?? iconos[ing]?.img} {...posicionGenerica(i, ingredientes.length)} />
        ))}
      </g>
    )
  },
  destino: (piezas) => {
    if (!piezas.at(-1)?.ing) return null
    const n = piezas.filter((p) => p.ing).length
    return posicionGenerica(n - 1, n)
  },
  duracion: () => 0,
}

/** Pasos del catálogo para las portadas y la galería. */
export const RECETAS: Record<string, Pieza[]> = Object.fromEntries(
  Object.entries(PLATOS).map(([id, plato]) => [id, plato.pasos.map(([accion, ing]) => ({ accion, ing }))]),
)

export const ESCENAS_COCINA: Record<string, EscenaCocina> = {
  ensalada_frutas: FRUTAS,
  ensalada: ENSALADA,
  sandwich: SANDWICH,
  arroz_con_pollo: ARROZ,
  desayuno: DESAYUNO,
}

/** Trozos sueltos para la galería. */
export const TROZOS_GALERIA: [string, ReactNode][] = [
  ['gajo de manzana', T.GajoManzana],
  ['rodaja de plátano', T.RodajaPlatano],
  ['media luna de naranja', T.MediaLunaNaranja],
  ['lechuga', T.TrozoLechuga],
  ['gajo de tomate', T.GajoTomate],
  ['rodaja de tomate', T.RodajaTomate],
  ['rodaja de zanahoria', T.RodajaZanahoria],
  ['dado de zanahoria', T.DadoZanahoria],
  ['palta', T.LaminaPalta],
  ['pollo', T.TrozoPollo],
  ['pan', T.RebanadaPan],
  ['queso', T.LaminaQueso],
  ['huevo frito', T.HuevoFrito],
]

