// Lo que dice la IA ahora mismo: se muestra como subtítulo y mueve la boca del personaje.
import { create } from 'zustand'

interface Habla {
  texto: string
  activa: boolean
}

export const useHabla = create<Habla>()(() => ({ texto: '', activa: false }))
