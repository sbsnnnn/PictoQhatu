// Los dos personajes de la IA: la cocinera Pica (Modo A: tú pides) y el cliente hambriento (Modo B: tú cocinas).
import type { ReactNode } from 'react'
import { LINEA } from './ingredientes'

export type Animo = 'neutral' | 'feliz' | 'pensando'
export type Rol = 'cocinera' | 'cliente'

const sw = { stroke: LINEA, strokeWidth: 3, strokeLinejoin: 'round', strokeLinecap: 'round' } as const

function Boca({ animo, hablando }: { animo: Animo; hablando: boolean }) {
  if (hablando) {
    return (
      <g className="boca-habla">
        <ellipse cx="80" cy="112" rx="8" ry="7" fill="#7A2B2B" {...sw} />
        <ellipse cx="80" cy="115" rx="4.5" ry="3" fill="#E8767A" />
      </g>
    )
  }
  if (animo === 'feliz') {
    return (
      <g>
        <path d="M64 106c2 16 30 16 32 0Z" fill="#7A2B2B" {...sw} />
        <path d="M70 112c4 4 16 4 20 0" fill="#E8767A" />
      </g>
    )
  }
  if (animo === 'pensando') return <ellipse cx="84" cy="113" rx="4" ry="3.6" fill="#7A2B2B" {...sw} />
  return <path d="M68 108c6 8 18 8 24 0" fill="none" {...sw} />
}

function Ojos({ animo }: { animo: Animo }) {
  return (
    <g>
      <g className="ojos">
        <ellipse cx="66" cy="94" rx="5" ry="6" fill={LINEA} />
        <ellipse cx="94" cy="94" rx="5" ry="6" fill={LINEA} />
        <circle cx="68" cy="92" r="1.8" fill="#fff" />
        <circle cx="96" cy="92" r="1.8" fill="#fff" />
      </g>
      {animo === 'pensando' ? (
        <>
          <path d="M58 80c5-4 11-4 16-1" fill="none" {...sw} strokeWidth={2.6} />
          <path d="M88 76c5-4 11-4 16 0" fill="none" {...sw} strokeWidth={2.6} />
        </>
      ) : (
        <>
          <path d="M58 82c5-3 11-3 16 0" fill="none" {...sw} strokeWidth={2.6} />
          <path d="M86 82c5-3 11-3 16 0" fill="none" {...sw} strokeWidth={2.6} />
        </>
      )}
    </g>
  )
}

function Cocinera({ animo, hablando }: { animo: Animo; hablando: boolean }) {
  return (
    <g>
      {/* cuerpo: chaqueta de cocina */}
      <path d="M26 200c0-34 20-58 54-58s54 24 54 58Z" fill="#fff" {...sw} />
      <path d="M62 146l18 26 18-26" fill="#2FA37E" {...sw} />
      <circle cx="80" cy="184" r="3.2" fill={LINEA} />
      <circle cx="80" cy="196" r="3.2" fill={LINEA} />
      <rect x="68" y="130" width="24" height="18" rx="6" fill="#D49360" {...sw} />
      {/* pelo detrás */}
      <path d="M38 96c-4-34 18-52 42-52s46 18 42 52c0 20-4 30-10 34H48c-6-4-10-14-10-34Z" fill="#2B1B1E" {...sw} />
      {/* cara */}
      <circle cx="80" cy="96" r="38" fill="#E3AA78" {...sw} />
      <circle cx="56" cy="106" r="7" fill="#F29A8A" opacity="0.55" />
      <circle cx="104" cy="106" r="7" fill="#F29A8A" opacity="0.55" />
      <path d="M44 88c4-22 20-34 38-32 16 0 32 10 34 30-12-10-22-14-36-14S54 78 44 88Z" fill="#2B1B1E" {...sw} />
      <Ojos animo={animo} />
      <Boca animo={animo} hablando={hablando} />
      {/* gorro */}
      <path d="M48 64c-14-4-16-24-2-30 2-14 20-20 30-10 6-10 26-8 30 6 14 4 14 24 0 28Z" fill="#fff" {...sw} />
      <rect x="48" y="60" width="64" height="14" rx="5" fill="#fff" {...sw} />
      <path d="M58 40c4-6 10-8 16-6" fill="none" stroke="#DCE6EE" strokeWidth="4" strokeLinecap="round" />
    </g>
  )
}

function Cliente({ animo, hablando }: { animo: Animo; hablando: boolean }) {
  return (
    <g>
      <path d="M26 200c0-34 20-58 54-58s54 24 54 58Z" fill="#3F78C4" {...sw} />
      <path d="M62 146l18 20 18-20" fill="#fff" {...sw} />
      <path d="M40 176h80M44 188h72" stroke="#F5C443" strokeWidth="5" strokeLinecap="round" />
      <rect x="68" y="130" width="24" height="18" rx="6" fill="#B87A4B" {...sw} />
      <circle cx="80" cy="96" r="38" fill="#C98B5B" {...sw} />
      <circle cx="56" cy="106" r="7" fill="#E5887A" opacity="0.5" />
      <circle cx="104" cy="106" r="7" fill="#E5887A" opacity="0.5" />
      <Ojos animo={animo} />
      <Boca animo={animo} hablando={hablando} />
      {/* chullo andino */}
      <path d="M40 90c-2-30 14-48 40-48s42 18 40 48c-14-14-26-18-40-18S54 76 40 90Z" fill="#C2373B" {...sw} />
      <path d="M44 74h72" stroke="#fff" strokeWidth="9" strokeLinecap="round" />
      <path d="M52 74l4-5 4 5-4 5ZM72 74l4-5 4 5-4 5ZM92 74l4-5 4 5-4 5Z" fill="#3F78C4" stroke={LINEA} strokeWidth="2" />
      <path d="M38 88c-10 8-10 28-4 38 5-6 8-16 8-30Z" fill="#C2373B" {...sw} />
      <path d="M122 88c10 8 10 28 4 38-5-6-8-16-8-30Z" fill="#C2373B" {...sw} />
      <circle cx="80" cy="40" r="7" fill="#F5C443" {...sw} />
    </g>
  )
}

export function Personaje({ rol, animo = 'neutral', hablando = false, className = '' }: { rol: Rol; animo?: Animo; hablando?: boolean; className?: string }) {
  const cuerpo: ReactNode = rol === 'cocinera' ? <Cocinera animo={animo} hablando={hablando} /> : <Cliente animo={animo} hablando={hablando} />
  return (
    <svg viewBox="0 0 160 200" className={`${animo === 'feliz' ? 'personaje-feliz' : ''} ${className}`} role="img" aria-label={rol === 'cocinera' ? 'La cocinera Pica' : 'El cliente'} focusable="false">
      {cuerpo}
    </svg>
  )
}
