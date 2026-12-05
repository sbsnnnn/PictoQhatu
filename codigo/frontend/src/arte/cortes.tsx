// Variantes "cortadas" de los ingredientes que se cortan (CORTAR). Mismo lienzo de 120 × 120.
import type { ReactNode } from 'react'
import { Cortado } from './noto'

export const CORTES: Record<string, ReactNode> = {
  manzana: Cortado('manzana', 4),
  platano: Cortado('platano', 4),
  naranja: Cortado('naranja', 3),
  lechuga: Cortado('lechuga', 3),
  tomate: Cortado('tomate', 3),
  zanahoria: Cortado('zanahoria', 4),
  palta: Cortado('palta', 3),
  pan: Cortado('pan', 3),
  pollo: Cortado('pollo', 3),
  queso: Cortado('queso', 3),
}
