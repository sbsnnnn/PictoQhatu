// Lluvia de confeti en CSS (sin librerías). Con "prefers-reduced-motion" no se dibuja.
import { useReducedMotion } from 'motion/react'
import { useMemo } from 'react'

const COLORES = ['#F5A524', '#2FA37E', '#E8484F', '#4C9AD6', '#FFD43B', '#8E6CE0', '#F2705F']

export function Confeti({ cantidad = 40, repetir = false, className = '' }: { cantidad?: number; repetir?: boolean; className?: string }) {
  const reducir = useReducedMotion()
  const piezas = useMemo(
    () =>
      Array.from({ length: cantidad }, (_, i) => ({
        left: Math.random() * 100,
        color: COLORES[i % COLORES.length],
        retraso: Math.random() * 1.2,
        duracion: 2.6 + Math.random() * 2.2,
        dx: (Math.random() - 0.5) * 160,
        giro: 360 + Math.random() * 540,
        w: 8 + Math.random() * 8,
        h: 12 + Math.random() * 10,
        redondo: i % 4 === 0,
      })),
    [cantidad],
  )
  if (reducir) return null
  return (
    <div aria-hidden className={`pointer-events-none fixed inset-0 z-40 overflow-hidden ${className}`}>
      {piezas.map((p, i) => (
        <span
          key={i}
          className="absolute top-0 block border-2 border-borde/60"
          style={{
            left: `${p.left}%`,
            width: p.w,
            height: p.redondo ? p.w : p.h,
            borderRadius: p.redondo ? '999px' : 3,
            background: p.color,
            ['--dx' as string]: `${p.dx}px`,
            ['--giro' as string]: `${p.giro}deg`,
            animation: `caer ${p.duracion}s ${p.retraso}s ${repetir ? 'infinite' : '1 both'} cubic-bezier(.3,.6,.5,1)`,
          }}
        />
      ))}
    </div>
  )
}
