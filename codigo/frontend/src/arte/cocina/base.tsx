// Piezas de movimiento que comparten todas las escenas de cocina: tiempos por etapas, saltos en arco,
// el cuchillo, la cuchara y la mano (dibujos Noto Emoji, el mismo estilo que las tarjetas).
import { motion, type Transition } from 'motion/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import cuchara from '../../assets/noto/cuchara.svg'
import cuchillo from '../../assets/noto/cuchillo.svg'
import manoPalma from '../../assets/noto/mano_palma.svg'
import manoPinza from '../../assets/noto/mano_pinza.svg'
import { URL_NOTO } from '../noto'

/** Multiplica todas las duraciones de la cocina. 1 = como se diseñó; 0.8 = un poco más rápido. */
export const VELOCIDAD = 1
export const ms = (t: number) => t * VELOCIDAD
const s = (t: number) => (t * VELOCIDAD) / 1000

/** Etapa actual de una animación: sube 1 en cada tiempo de la lista. Sin animar, va directo a la última. */
export function useEtapa(tiempos: number[], animar: boolean) {
  const [estado, setEstado] = useState({ animar, etapa: animar ? 0 : tiempos.length })
  const lista = useRef(tiempos)
  // Si algo que ya estaba dibujado empieza a animarse (el vaso vacío que se llena), arranca desde la etapa 0
  // en este mismo dibujo; antes se veía un instante el final (vaso lleno) antes de empezar.
  let etapa = estado.etapa
  if (estado.animar !== animar) {
    etapa = animar ? 0 : tiempos.length
    setEstado({ animar, etapa })
  }
  useEffect(() => {
    if (!animar) return
    const ts = lista.current.map((t, i) => setTimeout(() => setEstado({ animar: true, etapa: i + 1 }), ms(t)))
    return () => ts.forEach(clearTimeout)
  }, [animar])
  return etapa
}

/** Recuerda cuántas piezas había al montar: solo se animan las que llegan después. */
export function useNuevas(n: number) {
  const inicial = useRef(n)
  const visto = useRef(n)
  // Si la mesa se vació (cambio de fase), lo que llegue desde ahora es nuevo
  if (n < visto.current) inicial.current = n
  visto.current = n
  return inicial.current
}

type Cuadros = {
  x?: number[]
  y?: number[]
  rotate?: number[]
  scale?: number[]
  scaleX?: number[]
  scaleY?: number[]
  opacity?: number[]
}

const ultimo = (c: Cuadros) => Object.fromEntries(Object.entries(c).map(([k, v]) => [k, (v as number[])[(v as number[]).length - 1]]))
const primero = (c: Cuadros) => Object.fromEntries(Object.entries(c).map(([k, v]) => [k, (v as number[])[0]]))

/**
 * Mueve a sus hijos (dibujados en el origen) por una lista de cuadros clave.
 * Sin animar se dibuja directamente en el último cuadro.
 */
export function Mueve({
  anim,
  cuadros,
  dur,
  retraso = 0,
  times,
  ease = 'easeInOut',
  children,
}: {
  anim: boolean
  cuadros: Cuadros
  dur: number
  retraso?: number
  times?: number[]
  ease?: Transition['ease']
  children: ReactNode
}) {
  // Cada movimiento se hace una sola vez: terminado, queda quieto en su último cuadro aunque la mesa se vuelva a dibujar
  const [vivo, setVivo] = useState(anim)
  useEffect(() => {
    if (!anim) return
    const t = setTimeout(() => setVivo(false), ms(retraso + dur) + 120)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  if (!anim || !vivo) return (
      <motion.g initial={false} animate={ultimo(cuadros)} transition={{ duration: 0 }} style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
        {children}
      </motion.g>
    )
  return (
    <motion.g initial={primero(cuadros)} animate={cuadros} transition={{ duration: s(dur), delay: s(retraso), times, ease }} style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
      {children}
    </motion.g>
  )
}

/** Arco de salto de (x0, y0) a (x1, y1): sube `alto` por encima del punto más alto. */
export function arco(x0: number, y0: number, x1: number, y1: number, alto = 26, n = 10) {
  const xs: number[] = []
  const ys: number[] = []
  for (let i = 0; i <= n; i++) {
    const u = i / n
    xs.push(x0 + (x1 - x0) * u)
    ys.push(y0 + (y1 - y0) * u - 4 * alto * u * (1 - u))
  }
  return { x: xs, y: ys }
}

/** Una imagen Noto centrada en (x, y). */
export function Noto({ id, href, x = 0, y = 0, size, rot = 0, opacity }: { id?: string; href?: string; x?: number; y?: number; size: number; rot?: number; opacity?: number }) {
  return (
    <image
      href={href ?? URL_NOTO[id!]}
      x={x - size / 2}
      y={y - size / 2}
      width={size}
      height={size}
      opacity={opacity}
      transform={rot ? `rotate(${rot} ${x} ${y})` : undefined}
    />
  )
}

/** Sombra suave sobre la superficie. */
export const Sombra = ({ x, y, rx, ry = rx * 0.22, o = 0.16 }: { x: number; y: number; rx: number; ry?: number; o?: number }) => (
  <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="#000" opacity={o} />
)

// ---------- Utensilios Noto ----------
// Cuchillo Noto: mango arriba a la izquierda, punta en (124, 121) del lienzo de 128.
/** Cuchillo con la punta en el origen; `rot` lo gira desde su posición de la tarjeta (hoja hacia abajo a la derecha). */
export const CuchilloNoto = ({ rot = 25, escala = 0.4 }: { rot?: number; escala?: number }) => (
  <g transform={`rotate(${rot}) scale(${escala})`}>
    <image href={cuchillo} x={-124} y={-121} width={128} height={128} />
  </g>
)

/**
 * El cuchillo baja una vez en cada punto (x, y = donde toca la tabla) y sube entre golpe y golpe.
 * Empieza en `retraso` ms y dura `porGolpe` ms por cada golpe.
 */
export function Picar({ puntos, retraso = 0, porGolpe = 380, alto = 26, rot = 22, escala = 0.38 }: { puntos: [number, number][]; retraso?: number; porGolpe?: number; alto?: number; rot?: number; escala?: number }) {
  const xs: number[] = [puntos[0][0] + 14]
  const ys: number[] = [puntos[0][1] - alto - 14]
  const op: number[] = [0]
  for (const [x, y] of puntos) {
    xs.push(x, x)
    ys.push(y - alto, y)
    op.push(1, 1)
  }
  const [ux, uy] = puntos[puntos.length - 1]
  xs.push(ux + 8)
  ys.push(uy - alto - 10)
  op.push(0)
  const dur = porGolpe * puntos.length + 300
  return (
    <motion.g
      initial={{ x: xs[0], y: ys[0], opacity: 0 }}
      animate={{ x: xs, y: ys, opacity: op }}
      transition={{ duration: s(dur), delay: s(retraso), ease: 'easeInOut' }}
    >
      <CuchilloNoto rot={rot} escala={escala} />
    </motion.g>
  )
}

/** Tiempo en que cae el golpe número i de un Picar (para separar los trozos justo entonces). */
export const tiempoGolpe = (retraso: number, i: number, porGolpe = 380) => retraso + (porGolpe * (i * 2 + 2)) / 2

/** Cuchara Noto con el centro del cazo en el origen y el mango hacia arriba a la derecha. */
export const CucharaNoto = ({ escala = 0.42 }: { escala?: number }) => (
  <g transform={`scale(${escala}) rotate(-90)`}>
    <image href={cuchara} x={-34} y={-34} width={128} height={128} />
  </g>
)

/** Mano Noto que pellizca, con la pinza en el origen y los dedos hacia abajo. */
export const ManoPinzaNoto = ({ escala = 0.36 }: { escala?: number }) => (
  <g transform={`scale(${escala}) rotate(-120)`}>
    <image href={manoPinza} x={-34} y={-46} width={128} height={128} />
  </g>
)

/** Mano Noto con la palma hacia abajo; el origen queda bajo la palma. */
export const ManoPalmaNoto = ({ escala = 0.42 }: { escala?: number }) => (
  <g transform={`scale(${escala})`}>
    <image href={manoPalma} x={-56} y={-54} width={128} height={128} />
  </g>
)

/**
 * Un ingrediente Noto dividido en `n` tiras verticales. Cada corte hecho separa un poco las tiras,
 * como cuando el cuchillo va avanzando de izquierda a derecha.
 */
export function Tiras({ id, x, y, size, n, cortes, sep = 5, rot = 0, opacity = 1 }: { id: string; x: number; y: number; size: number; n: number; cortes: number; sep?: number; rot?: number; opacity?: number }) {
  const w = size / n
  return (
    <motion.g initial={false} animate={{ opacity }} transition={{ duration: s(250) }}>
      <g transform={rot ? `rotate(${rot} ${x} ${y})` : undefined}>
        {Array.from({ length: n }, (_, i) => {
          let dx = 0
          for (let j = 0; j < Math.min(cortes, n - 1); j++) dx += i > j ? sep / 2 : -sep / 2
          return (
            <motion.g key={i} initial={false} animate={{ x: dx, rotate: cortes > i && i > 0 ? (i - n / 2) * 2 : 0 }} transition={{ type: 'spring', stiffness: 300, damping: 16 }}>
              <svg x={x - size / 2 + w * i} y={y - size / 2} width={w} height={size} viewBox={`${(i * 128) / n} 0 ${128 / n} 128`} overflow="hidden">
                <image href={URL_NOTO[id]} x="0" y="0" width="128" height="128" />
              </svg>
            </motion.g>
          )
        })}
      </g>
    </motion.g>
  )
}

/** Aparece con un fundido corto en la etapa indicada. */
export function Aparece({ ver, children, dur = 220 }: { ver: boolean; children: ReactNode; dur?: number }) {
  return (
    <motion.g initial={false} animate={{ opacity: ver ? 1 : 0 }} transition={{ duration: s(dur) }} style={{ pointerEvents: 'none' }}>
      {children}
    </motion.g>
  )
}
