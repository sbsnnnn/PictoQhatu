// ¿Lleva el jugador un rato sin tocar nada? Sirve para que la mano guía aparezca sola.
import { useEffect, useState } from 'react'

/** Segundos sin tocar antes de mostrar la mano (la consigna pedía entre 6 y 8). */
export const MS_INACTIVIDAD = 7000

/**
 * Devuelve true cuando pasan `ms` sin toques ni teclas mientras `habilitado` es true.
 * Cualquier toque lo vuelve a false y reinicia la cuenta; cambiar `reinicio` (por ejemplo, la ronda) también.
 */
export function useInactividad(habilitado: boolean, reinicio: unknown = null, ms = MS_INACTIVIDAD) {
  const [inactivo, setInactivo] = useState(false)
  const [toques, setToques] = useState(0)

  useEffect(() => {
    const tocar = () => setToques((n) => n + 1)
    window.addEventListener('pointerdown', tocar)
    window.addEventListener('keydown', tocar)
    return () => {
      window.removeEventListener('pointerdown', tocar)
      window.removeEventListener('keydown', tocar)
    }
  }, [])

  useEffect(() => {
    setInactivo(false)
    if (!habilitado) return
    const t = setTimeout(() => setInactivo(true), ms)
    return () => clearTimeout(t)
  }, [habilitado, reinicio, toques, ms])

  return inactivo
}

/** Cuenta los toques en la pantalla: útil para esconder una guía en cuanto el jugador actúa. */
export function useToques() {
  const [n, setN] = useState(0)
  useEffect(() => {
    const tocar = () => setN((v) => v + 1)
    window.addEventListener('pointerdown', tocar)
    window.addEventListener('keydown', tocar)
    return () => {
      window.removeEventListener('pointerdown', tocar)
      window.removeEventListener('keydown', tocar)
    }
  }, [])
  return n
}
