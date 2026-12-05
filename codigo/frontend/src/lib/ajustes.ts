// Preferencias del jugador o del educador: paleta de colores, sonido y último modo elegido.
// Viven en el navegador (localStorage). Si no hay almacenamiento, todo sigue funcionando con los valores por defecto.
import { create } from 'zustand'

export type Tema = 'menta' | 'calida'
/** A: Yo pido (pedir y luego preparar) · B: Yo cocino (juntar y preparar). */
export type Modo = 'A' | 'B'

const leer = (clave: string) => {
  try {
    return localStorage.getItem(clave)
  } catch {
    return null
  }
}
const guardar = (clave: string, valor: string) => {
  try {
    localStorage.setItem(clave, valor)
  } catch {
    /* sin almacenamiento: la preferencia dura hasta recargar */
  }
}

const temaGuardado = (): Tema => (leer('pictococina.tema') === 'calida' ? 'calida' : 'menta')
const modoGuardado = (): Modo => {
  const m = leer('pictococina.modo')
  return m === 'B' ? 'B' : 'A' // un 'AB' guardado de antes (modo que ya no existe) pasa a Yo pido
}

function aplicarTema(t: Tema) {
  document.documentElement.dataset.tema = t
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'menta' ? '#17756a' : '#c2410c')
}

interface Ajustes {
  tema: Tema
  sonido: boolean
  modo: Modo
  /** La voz nombra cada carta y la carta se enciende mientras la nombra (por defecto sí). */
  leerCartas: boolean
  cambiarTema: () => void
  alternarSonido: () => void
  elegirModo: (m: Modo) => void
  alternarLeerCartas: () => void
}

export const useAjustes = create<Ajustes>()((set, get) => ({
  tema: temaGuardado(),
  sonido: leer('pictococina.sonido') !== 'no',
  modo: modoGuardado(),
  leerCartas: leer('pictococina.leer') !== 'no',
  cambiarTema: () => {
    const t: Tema = get().tema === 'menta' ? 'calida' : 'menta'
    guardar('pictococina.tema', t)
    aplicarTema(t)
    set({ tema: t })
  },
  alternarSonido: () => {
    const s = !get().sonido
    guardar('pictococina.sonido', s ? 'si' : 'no')
    set({ sonido: s })
  },
  elegirModo: (m) => {
    guardar('pictococina.modo', m)
    set({ modo: m })
  },
  alternarLeerCartas: () => {
    const l = !get().leerCartas
    guardar('pictococina.leer', l ? 'si' : 'no')
    set({ leerCartas: l })
  },
}))

if (typeof document !== 'undefined') aplicarTema(useAjustes.getState().tema)
