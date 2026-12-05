// Trozos de ingredientes dibujados a mano en el estilo de Noto Emoji (las tarjetas): colores planos con
// una zona de luz y una de sombra, sin contorno negro. Todos están centrados en el origen y miden
// unas 24 unidades; quien los usa los escala.
import type { ReactNode } from 'react'

// ---------- Fruta ----------
export const GajoManzana = (
  <g>
    <path d="M-11 8L-11-10A18 18 0 0 1 8 8Z" fill="#FFF3D1" />
    <path d="M-11 8L-11-10A18 18 0 0 1 8 8Z" fill="#F5DDA2" opacity=".55" transform="translate(0 3) scale(1 .7)" />
    <path d="M-11-10A18 18 0 0 1 8 8" fill="none" stroke="#E0312B" strokeWidth="4.5" strokeLinecap="round" />
    <path d="M-9-8.6A15.5 15.5 0 0 1 3-3" fill="none" stroke="#FF8A80" strokeWidth="1.4" strokeLinecap="round" opacity=".8" />
    <ellipse cx="-6.5" cy="3" rx="1.6" ry="2.8" fill="#6D4C41" transform="rotate(-45 -6.5 3)" />
    <ellipse cx="-3" cy="5.5" rx="1.4" ry="2.4" fill="#6D4C41" transform="rotate(-60 -3 5.5)" />
  </g>
)

export const RodajaPlatano = (
  <g>
    <ellipse cy="2" rx="10" ry="7" fill="#E2BC5A" />
    <ellipse rx="10" ry="7" fill="#FFF6D6" />
    <ellipse rx="10" ry="7" fill="none" stroke="#F2CF5B" strokeWidth="1.6" />
    <ellipse rx="4.5" ry="3" fill="#F6E6AE" />
    <circle cx="0" cy="-1.4" r="0.9" fill="#B88A3E" />
    <circle cx="-1.3" cy="1" r="0.9" fill="#B88A3E" />
    <circle cx="1.3" cy="1" r="0.9" fill="#B88A3E" />
    <ellipse cx="-4.5" cy="-3.6" rx="2.6" ry="1.1" fill="#fff" opacity=".8" />
  </g>
)

export const MediaLunaNaranja = (
  <g>
    <path d="M-12 3A12 12 0 0 1 12 3Z" fill="#FFB547" />
    <path d="M-12 3A12 12 0 0 1 12 3" fill="none" stroke="#F57C00" strokeWidth="3.2" />
    <path d="M-9.6 3A9.6 9.6 0 0 1 9.6 3" fill="none" stroke="#FFF3E0" strokeWidth="1.2" />
    <path d="M0 3L-7 -3M0 3L-3.4 -6M0 3L0 -7M0 3L3.4 -6M0 3L7 -3" stroke="#FFE0A8" strokeWidth="1.3" strokeLinecap="round" />
    <path d="M-12 3H12" stroke="#F0A53A" strokeWidth="1.6" />
  </g>
)

// ---------- Verdura ----------
export const TrozoLechuga = (
  <g>
    <path d="M-13 4C-15-2-11-8-6-7-5-12 2-13 4-8 9-10 15-4 12 1 14 6 9 10 4 8 1 11-6 11-7 7-11 9-15 7-13 4Z" fill="#6DB33F" />
    <path d="M-9 3C-10-1-7-5-4-4-3-8 2-9 3-5 7-6 10-2 8 1 9 4 6 7 3 5 1 7-4 7-5 5-7 6-10 5-9 3Z" fill="#A5D46A" />
    <path d="M-8 4C-3 1 2-1 8-5M-2 2-3-3M3 0 4-5" fill="none" stroke="#E2F2C4" strokeWidth="1.5" strokeLinecap="round" />
  </g>
)

export const GajoTomate = (
  <g>
    <path d="M-11 8L-11-10A18 18 0 0 1 8 8Z" fill="#F0554A" />
    <path d="M-7 5L-7-4A10 10 0 0 1 2 5Z" fill="#FF9E8F" />
    <path d="M-11-10A18 18 0 0 1 8 8" fill="none" stroke="#C62828" strokeWidth="4" strokeLinecap="round" />
    <path d="M-9-8.4A15 15 0 0 1 2-3.5" fill="none" stroke="#FF8A80" strokeWidth="1.3" strokeLinecap="round" />
    <circle cx="-4" cy="1" r="1.1" fill="#FFF3A6" />
    <circle cx="-1" cy="3.4" r="1.1" fill="#FFF3A6" />
    <circle cx="-4.6" cy="4" r="1" fill="#FFF3A6" />
  </g>
)

/** Rodaja de tomate vista desde arriba en perspectiva (para el sándwich). */
export const RodajaTomate = (
  <g>
    <ellipse cy="1.6" rx="12" ry="5" fill="#B3221C" />
    <ellipse rx="12" ry="5" fill="#E53935" />
    <ellipse rx="9.6" ry="3.7" fill="#FF6F5E" />
    <ellipse cx="-4.4" cy="0" rx="2.8" ry="1.6" fill="#FFB3A8" />
    <ellipse cx="4.4" cy="0" rx="2.8" ry="1.6" fill="#FFB3A8" />
    <ellipse cx="0" cy="-1.6" rx="2.4" ry="1.2" fill="#FFB3A8" />
    <circle cx="-4.4" cy="0" r=".8" fill="#FFF3A6" />
    <circle cx="4.4" cy="0" r=".8" fill="#FFF3A6" />
    <circle cx="0" cy="-1.6" r=".7" fill="#FFF3A6" />
  </g>
)

export const RodajaZanahoria = (
  <g>
    <ellipse cy="2" rx="8" ry="5.6" fill="#D85F00" />
    <ellipse rx="8" ry="5.6" fill="#FB8C00" />
    <ellipse rx="4.2" ry="2.8" fill="#FFB74D" />
    <path d="M0-2.8V-5.6M3-2 5.6-4M-3-2-5.6-4" stroke="#FFA726" strokeWidth=".9" />
    <ellipse cx="-3.6" cy="-3" rx="2" ry=".9" fill="#FFE0B2" opacity=".8" />
  </g>
)

/** Dadito de zanahoria (para el arroz con pollo). */
export const DadoZanahoria = (
  <g>
    <path d="M0-4.5 4.5-2.2 0 0-4.5-2.2Z" fill="#FFB74D" />
    <path d="M-4.5-2.2 0 0V4.6L-4.5 2.4Z" fill="#FB8C00" />
    <path d="M4.5-2.2 0 0V4.6L4.5 2.4Z" fill="#E06A00" />
  </g>
)

export const LaminaPalta = (
  <g>
    <path d="M-13 6C-11-10 11-10 13 6 6 2-6 2-13 6Z" fill="#B7DB7E" />
    <path d="M-9 3.6C-7-6 7-6 9 3.6 4 1.6-4 1.6-9 3.6Z" fill="#E4EE9B" />
    <path d="M-13 6C-11-10 11-10 13 6" fill="none" stroke="#3E6B1F" strokeWidth="2.4" strokeLinecap="round" />
    <path d="M-8-3C-4-6 2-6.4 6-5" fill="none" stroke="#F4F8C8" strokeWidth="1.2" strokeLinecap="round" />
  </g>
)

// ---------- Pan, pollo, queso ----------
export const TrozoPollo = (
  <g>
    <path d="M-14 2C-14-4-6-7 2-6 10-6 15-3 14 2 13 6 4 7-3 6-10 6-14 5-14 2Z" fill="#B96E33" />
    <path d="M-13 0C-13-5-6-7 2-6.6 9-6.6 14-4 13 0 12 3 4 4-3 3.6-10 3.6-13 2.6-13 0Z" fill="#E2A062" />
    <path d="M-8-3-5 1M-2-4.4 1 0M4-4 7 0M9-3.4 11-1" stroke="#A55B24" strokeWidth="1.4" strokeLinecap="round" />
    <path d="M-10-3C-6-5.4 0-5.6 4-5" fill="none" stroke="#F7CD98" strokeWidth="1.4" strokeLinecap="round" />
  </g>
)

/** Rebanada de pan de molde vista de frente (desayuno). */
export const RebanadaPan = (
  <g>
    <path d="M-12 13V-3C-16-6-15-14-8-14-4-18 4-18 8-14 15-14 16-6 12-3V13Z" fill="#C97A30" />
    <path d="M-9 10.6V-2.4C-12.4-5-11.6-11-6.6-11-3.4-14.4 3.4-14.4 6.6-11 11.6-11 12.4-5 9-2.4V10.6Z" fill="#F8E3B3" />
    <g fill="#E3C487">
      <circle cx="-4" cy="-4" r=".9" />
      <circle cx="3" cy="-7" r=".9" />
      <circle cx="5" cy="2" r=".9" />
      <circle cx="-3" cy="5" r=".9" />
      <circle cx="1" cy="-1" r=".8" />
    </g>
  </g>
)

export const LaminaQueso = (
  <g>
    <path d="M-11-9H11V7C8 10 5 6 2 9-1 12-4 7-7 9-9 10-11 8-11 7Z" fill="#FFD54F" />
    <path d="M-11-9H11V-6H-11Z" fill="#FFE58A" />
    <circle cx="-5" cy="-1" r="2.2" fill="#F6B51E" />
    <circle cx="4" cy="2" r="1.6" fill="#F6B51E" />
    <circle cx="5" cy="-5" r="1.2" fill="#F6B51E" />
  </g>
)

// ---------- Capas del sándwich (vista de tres cuartos) ----------
// Silueta de una rebanada de pan de molde (la misma de RebanadaPan), acostada: se aplasta en alto.
const SILUETA = 'M-12 13V-3C-16-6-15-14-8-14-4-18 4-18 8-14 15-14 16-6 12-3V13Z'
const MIGA = 'M-9.6 10.6V-2.4C-12.8-5-12-11-6.8-11-3.4-14.4 3.4-14.4 6.8-11 12-11 12.8-5 9.6-2.4V10.6Z'

/** Rebanada acostada: cara de miga arriba y el canto de corteza abajo. Mide unas 64 × 30. */
export function CapaPan(): ReactNode {
  return (
    <g>
      <g transform="translate(0 6) scale(2.7 .75)">
        <path d={SILUETA} fill="#B9682A" />
      </g>
      <g transform="scale(2.7 .75)">
        <path d={SILUETA} fill="#D98B43" />
        <path d={MIGA} fill="#F7E0AA" />
      </g>
      <g fill="#E6C78E">
        <ellipse cx="-14" cy="-3" rx="1.6" ry=".8" />
        <ellipse cx="6" cy="-6" rx="1.6" ry=".8" />
        <ellipse cx="16" cy="2" rx="1.6" ry=".8" />
        <ellipse cx="-4" cy="4" rx="1.6" ry=".8" />
        <ellipse cx="-20" cy="3" rx="1.4" ry=".7" />
      </g>
      <path d="M-20 -6C-12 -9 -2 -10 6 -9" fill="none" stroke="#FFF4D6" strokeWidth="1.6" strokeLinecap="round" opacity=".8" />
    </g>
  )
}

/** Hoja de lechuga extendida con borde rizado que sobresale del pan. */
export function CapaLechuga(): ReactNode {
  const n = 22
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2
    const r = i % 2 ? 1 : 1.12
    return [Math.cos(a) * 38 * r, Math.sin(a) * 13 * r]
  })
  let d = `M${pts[0][0]} ${pts[0][1]}`
  for (let i = 1; i <= n; i++) {
    const [x, y] = pts[i % n]
    const [px, py] = pts[i - 1]
    d += `Q${(px + x) / 2 + (x - px) * 0.1} ${(py + y) / 2 + 3} ${x} ${y}`
  }
  return (
    <g>
      <path d={d} fill="#4E9A2C" transform="translate(0 3)" />
      <path d={d} fill="#6DB33F" />
      <ellipse rx="28" ry="8" fill="#A5D46A" />
      <path d="M-24 1C-10-3 8-3 24 1M-8-1-12-6M6-1 9-6" fill="none" stroke="#D7EDB5" strokeWidth="1.4" strokeLinecap="round" />
    </g>
  )
}

// ---------- Desayuno: huevo frito y jarrita de leche ----------
// Clara y yema copiadas del emoji Noto 🍳 (la sartén), para que el huevo que se sirve sea el mismo de la sartén.
const CLARA = 'M33.46 67.68c6.02 9.63 16.16 6.68 20.38 6.79s3.91 1.54 10.04 1.42c7.46-.14 18.16-9.92 20.27-25.1c2.39-17.2-6.38-32.67-20.63-33.12c-5.54-.17-10.73 1.21-14.73 6.48c-4.24 5.58-4.51 12.84-6.88 15.62c-4 4.71-16.57 14.92-8.45 27.91'
const YEMA = 'M49.88 55.47c4.13 6.01 14.42 7.59 19.99 2.15c5.56-5.44 5.34-13.83.45-18.82c-5.95-6.08-15.1-5.1-19.99.79c-4.61 5.58-3.2 11.88-.45 15.88'
const BRILLO_YEMA = 'M52.71 52.74c4.07.74 3.55-5.32 5.43-7.65s5.87-2.33 5.65-5.21s-6.54-3.44-10.53 1.33c-3.88 4.65-4.2 10.86-.55 11.53'

/** Huevo frito (clara y yema), centrado en el origen; mide unas 25 unidades. */
export const HuevoFrito = (
  <g transform="scale(.42) translate(-58 -46)">
    <path d={CLARA} fill="#D5DCE1" transform="translate(0 4)" />
    <path d={CLARA} fill="#FFFFFF" />
    <path d={YEMA} fill="#FF8E00" />
    <path d={BRILLO_YEMA} fill="#FFB502" />
  </g>
)

/** Jarrita de leche (centrada en el origen, pico a la izquierda). */
export const Jarra = (
  <g>
    <path d="M-9-11H7L9 11H-11Z" fill="#FAFCFD" stroke="#B9C7D1" strokeWidth="1.4" strokeLinejoin="round" />
    <path d="M-9-11-14-14-9-6Z" fill="#FAFCFD" stroke="#B9C7D1" strokeWidth="1.4" strokeLinejoin="round" />
    <path d="M7-6C14-6 14 5 8 5" fill="none" stroke="#B9C7D1" strokeWidth="3.4" strokeLinecap="round" />
    <path d="M7-6C14-6 14 5 8 5" fill="none" stroke="#FAFCFD" strokeWidth="1.6" strokeLinecap="round" />
    <rect x="-10" y="-1" width="18.4" height="5" fill="#4FA3E0" />
    <path d="M-6-8V7" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
  </g>
)

// ---------- Sándwich visto de lado ----------
// Cada capa es una franja con su propio alto: se apilan una ENCIMA de otra, sin meterse en la de abajo.
// El origen es el centro de la base de la capa (y = 0 abajo; dibujan hacia arriba).
/** Ancho de las rebanadas de pan del sándwich: todas las capas caben dentro de este ancho. */
export const ANCHO_PAN = 72
export const ALTO_CAPA: Record<string, number> = { pan: 16, pollo: 10, lechuga: 10, tomate: 10, tapa: 19 }

/** Rebanada de pan acostada, vista de lado: corteza dorada y miga clara. La tapa es un poco más alta. */
export function PanLado({ tapa = false }: { tapa?: boolean }): ReactNode {
  const w = ANCHO_PAN
  const h = tapa ? ALTO_CAPA.tapa : ALTO_CAPA.pan
  return (
    <g>
      <rect x={-w / 2} y={-h} width={w} height={h} rx={tapa ? 9 : 5} fill="#C97A30" />
      <rect x={-w / 2 + 4} y={-h + (tapa ? 6 : 4)} width={w - 8} height={h - (tapa ? 10 : 8)} rx={3} fill="#F7E0AA" />
      <g fill="#E3C487">
        <ellipse cx={-20} cy={-h / 2} rx={1.6} ry={0.8} />
        <ellipse cx={4} cy={-h / 2 + 0.6} rx={1.6} ry={0.8} />
        <ellipse cx={22} cy={-h / 2 - 0.4} rx={1.6} ry={0.8} />
      </g>
      <path d={`M${-w / 2 + 8} ${-h + 2}H${w / 2 - 16}`} stroke="#E9A55C" strokeWidth="1.8" strokeLinecap="round" />
    </g>
  )
}

/** Un trozo de pollo visto de lado (tres forman la capa). Mide 22 × 10. */
export const PolloLado = (
  <g transform="scale(1 1.25)">
    <rect x={-11} y={-8} width={22} height={8} rx={4} fill="#B96E33" />
    <rect x={-10} y={-8} width={20} height={5.6} rx={2.8} fill="#E2A062" />
    <path d="M-6-6.6-4.4-4.6M-1-6.8.6-4.8M4-6.6 5.6-4.6" stroke="#A55B24" strokeWidth="1.2" strokeLinecap="round" />
  </g>
)

/** Una rodaja de tomate vista de lado (tres forman la capa). Mide 22 × 10. */
export const TomateLado = (
  <g transform="scale(1 1.25)">
    <rect x={-11} y={-8} width={22} height={8} rx={4} fill="#C62828" />
    <rect x={-9} y={-6.4} width={18} height={4.8} rx={2.4} fill="#FF6F5E" />
    <circle cx={-4.5} cy={-4} r={0.9} fill="#FFF3A6" />
    <circle cx={0} cy={-4} r={0.9} fill="#FFF3A6" />
    <circle cx={4.5} cy={-4} r={0.9} fill="#FFF3A6" />
  </g>
)

/** Hoja de lechuga vista de lado: franja verde con el borde rizado. Mide ANCHO_PAN + 4 × 9. */
export function LechugaLado(): ReactNode {
  const w = ANCHO_PAN + 4
  const n = 12
  let arriba = `M${-w / 2} -2`
  for (let i = 0; i < n; i++) {
    const x0 = -w / 2 + (w * i) / n
    const x1 = -w / 2 + (w * (i + 1)) / n
    arriba += `Q${(x0 + x1) / 2} ${i % 2 ? -7 : -8.5} ${x1} -3.5`
  }
  const d = `${arriba}L${w / 2} 0H${-w / 2}Z`
  return (
    <g transform="scale(1 1.3)">
      <path d={d} fill="#4E9A2C" />
      <path d={d} fill="#6DB33F" transform="translate(0 -1.2) scale(1 .82)" />
      <path d={`M${-w / 2 + 6} -3.4H${w / 2 - 6}`} stroke="#A5D46A" strokeWidth="1.4" strokeLinecap="round" />
    </g>
  )
}
