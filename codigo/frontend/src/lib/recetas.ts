import platos from '../../../../datos/escenarios/platos.json'

type Plato = { nombre: string; pasos: Paso[] }
export type Paso = [string, string | null]

// TypeScript importa los pasos del JSON como listas; el catálogo define pares.
export const PLATOS = platos as unknown as Record<string, Plato>
