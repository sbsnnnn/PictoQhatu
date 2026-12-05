// Ilustraciones de los 13 ingredientes: Noto Emoji (ver noto.tsx). LINEA es el contorno de lo que se dibuja a mano.
import type { ReactNode } from 'react'
import { Entero } from './noto'

export const LINEA = '#3a2a2e'

export const ARTE: Record<string, ReactNode> = Object.fromEntries(
  ['pan', 'pollo', 'lechuga', 'tomate', 'zanahoria', 'palta', 'manzana', 'platano', 'naranja', 'huevo', 'leche', 'queso', 'arroz'].map((id) => [id, Entero(id)]),
)
