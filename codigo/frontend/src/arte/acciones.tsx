// Íconos grandes de las acciones y de los botones de control, dibujados para que se entiendan sin leer.
import type { ReactNode } from 'react'
import { LINEA } from './ingredientes'

const sw = { stroke: LINEA, strokeWidth: 3, strokeLinejoin: 'round', strokeLinecap: 'round' } as const

const Cortar = (
  <g>
    <ellipse cx="60" cy="106" rx="36" ry="5" fill="#000" opacity="0.12" />
    <g transform="rotate(-38 60 60)">
      <path d="M22 50h52c14 0 24 6 30 12-6 6-16 12-30 12H22Z" fill="#DDE5EE" {...sw} />
      <path d="M26 56h46c10 0 18 3 24 6-6 3-14 6-24 6H26Z" fill="#F7FAFD" />
      <rect x="2" y="48" width="26" height="28" rx="7" fill="#8B5A2B" {...sw} />
      <circle cx="10" cy="62" r="2.6" fill="#F2D4A8" />
      <circle cx="20" cy="62" r="2.6" fill="#F2D4A8" />
    </g>
    <path d="M86 24l6-8M96 34l9-3M78 18l1-9" stroke="#F5A524" strokeWidth="4" strokeLinecap="round" />
  </g>
)

const Poner = (
  <g>
    <ellipse cx="60" cy="98" rx="42" ry="12" fill="#fff" {...sw} />
    <ellipse cx="60" cy="96" rx="30" ry="7" fill="#E5EEF5" />
    <path d="M60 14v44" stroke={LINEA} strokeWidth="19" strokeLinecap="round" />
    <path d="M60 14v44" stroke="#2FA37E" strokeWidth="13" strokeLinecap="round" />
    <path d="M36 50 60 78 84 50Z" fill="#2FA37E" {...sw} />
    <path d="M60 16v32" stroke="#8FE0C2" strokeWidth="3" strokeLinecap="round" />
    <path d="M24 30l-5-6M96 30l5-6M22 52l-8 0M98 52l8 0" stroke="#F5A524" strokeWidth="4" strokeLinecap="round" />
  </g>
)

const Mezclar = (
  <g>
    <ellipse cx="60" cy="100" rx="38" ry="6" fill="#000" opacity="0.12" />
    <path d="M14 56h92c0 28-18 46-46 46S14 84 14 56Z" fill="#53A6E3" {...sw} />
    <ellipse cx="60" cy="56" rx="46" ry="12" fill="#2F7DBB" {...sw} />
    <ellipse cx="60" cy="56" rx="38" ry="8.5" fill="#FFD27A" />
    <path d="M36 56c8-5 24-5 30 0s14 3 20-1" fill="none" stroke="#F7931E" strokeWidth="3.4" strokeLinecap="round" />
    <path d="M44 60c10 4 24 3 32-1" fill="none" stroke="#E2362A" strokeWidth="3" strokeLinecap="round" />
    <path d="M52 52c6-3 14-3 18 0" fill="none" stroke="#6CC04A" strokeWidth="3" strokeLinecap="round" />
    <g transform="rotate(28 84 28)">
      <rect x="80" y="2" width="9" height="46" rx="4.5" fill="#C98B4B" {...sw} />
      <ellipse cx="84.5" cy="56" rx="12" ry="9" fill="#E3B16F" {...sw} />
    </g>
    <path d="M22 28c6-9 18-12 28-8M96 76c4 4 4 9 1 13" fill="none" stroke="#F5A524" strokeWidth="4" strokeLinecap="round" />
  </g>
)

const Preparar = (
  <g>
    <ellipse cx="60" cy="108" rx="34" ry="5" fill="#000" opacity="0.12" />
    <path d="M30 56c-14-2-18-22-4-28 4-14 22-18 30-6 8-8 24-4 26 8 14 2 18 20 4 26Z" fill="#fff" {...sw} />
    <path d="M32 70h56l-3 32a6 6 0 0 1-6 5H41a6 6 0 0 1-6-5Z" fill="#fff" {...sw} />
    <path d="M32 70h56l-1 12H33Z" fill="#2FA37E" stroke={LINEA} strokeWidth="3" strokeLinejoin="round" />
    <path d="M40 46c-4-8 2-14 8-14" fill="none" stroke="#E5EEF5" strokeWidth="4" strokeLinecap="round" />
    <circle cx="60" cy="94" r="4" fill="#F5A524" stroke={LINEA} strokeWidth="2" />
  </g>
)

const Quiero = (
  <g>
    <ellipse cx="60" cy="108" rx="30" ry="4" fill="#000" opacity="0.1" />
    <path d="M18 22h84a8 8 0 0 1 8 8v44a8 8 0 0 1-8 8H72l-14 20-4-20H18a8 8 0 0 1-8-8V30a8 8 0 0 1 8-8Z" fill="#fff" {...sw} />
    <path d="M60 68C36 52 34 34 46 30c8-3 14 2 14 8 0-6 6-11 14-8 12 4 10 22-14 38Z" fill="#E8484F" {...sw} />
    <ellipse cx="48" cy="39" rx="4" ry="3" fill="#fff" opacity="0.6" transform="rotate(-30 48 39)" />
  </g>
)

const Si = (
  <g>
    <circle cx="60" cy="60" r="46" fill="#2FA365" {...sw} />
    <path d="M32 62 52 82 90 40" fill="none" stroke={LINEA} strokeWidth="17" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M32 62 52 82 90 40" fill="none" stroke="#fff" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
  </g>
)

const No = (
  <g>
    <circle cx="60" cy="60" r="46" fill="#7A8CA3" {...sw} />
    <path d="M40 40 80 80M80 40 40 80" fill="none" stroke={LINEA} strokeWidth="17" strokeLinecap="round" />
    <path d="M40 40 80 80M80 40 40 80" fill="none" stroke="#fff" strokeWidth="11" strokeLinecap="round" />
  </g>
)

const Ayuda = (
  <g>
    <ellipse cx="60" cy="108" rx="22" ry="4" fill="#000" opacity="0.1" />
    <path d="M60 10C38 10 24 26 24 44c0 12 6 20 13 27 4 4 5 8 5 12h36c0-4 1-8 5-12 7-7 13-15 13-27 0-18-14-34-36-34Z" fill="#FFD84A" {...sw} />
    <path d="M42 44c0-10 8-18 18-18" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.8" />
    <rect x="42" y="86" width="36" height="9" rx="4" fill="#C3CCD6" {...sw} />
    <rect x="48" y="97" width="24" height="9" rx="4.5" fill="#C3CCD6" {...sw} />
    <path d="M60 83V60M50 52l10 10 10-10" fill="none" stroke="#E58A12" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
  </g>
)

export const ACCIONES_ARTE: Record<string, ReactNode> = {
  CORTAR: Cortar,
  PONER: Poner,
  MEZCLAR: Mezclar,
  PREPARAR: Preparar,
  QUIERO: Quiero,
  SI: Si,
  NO: No,
  AYUDA: Ayuda,
}
