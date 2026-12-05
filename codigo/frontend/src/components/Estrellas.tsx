import { motion, useReducedMotion } from 'motion/react'
import { IconoEstrella } from './Iconos'

/** Tres estrellas que aparecen una a una. Siempre son tres: pedir ayuda nunca resta. */
export function Estrellas({ className = '' }: { className?: string }) {
  const reducir = useReducedMotion() ?? false
  return (
    <ul className={`flex items-end justify-center gap-2 ${className}`} aria-label="Tres estrellas">
      {[0, 1, 2].map((i) => (
        <motion.li
          key={i}
          initial={reducir ? { opacity: 0 } : { scale: 0, rotate: -40, opacity: 0 }}
          animate={{ scale: 1, rotate: 0, opacity: 1 }}
          transition={{ delay: 0.5 + i * 0.28, type: 'spring', stiffness: 300, damping: 12 }}
          className={i === 1 ? '-translate-y-3' : ''}
        >
          <IconoEstrella className="size-14 text-acento drop-shadow-[0_3px_0_rgb(31_42_51/0.35)] sm:size-20 [&_path]:stroke-borde" />
        </motion.li>
      ))}
    </ul>
  )
}
