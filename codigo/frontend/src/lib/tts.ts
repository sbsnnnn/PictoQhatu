// Voz en español con la Web Speech API del navegador: gratis, sin servidor y sin claves.
// Elige la voz más natural que haya instalada (en Edge: "Microsoft Dalia Online (Natural)"; en Chrome: "Google español").
// Si no hay voz, todo sigue funcionando: el subtítulo siempre está visible.
import { useAjustes } from './ajustes'
import { useHabla } from './habla'
import type { Picto } from './protocol'

const sintesis = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null

let voz: SpeechSynthesisVoice | null = null

const REGION: Record<string, number> = { 'es-pe': 9, 'es-419': 8, 'es-us': 7, 'es-mx': 6, 'es-co': 5, 'es-ar': 4, 'es-cl': 4, 'es-es': 2 }
const NOMBRES_AMABLES = ['dalia', 'sabina', 'paulina', 'helena', 'camila', 'catalina', 'elvira', 'lucia', 'mia', 'valentina', 'salome', 'paloma']

function puntaje(v: SpeechSynthesisVoice) {
  const nombre = v.name.toLowerCase()
  const region = v.lang.replace('_', '-').toLowerCase()
  let p = REGION[region] ?? 1
  if (nombre.includes('natural')) p += 60 // voces neuronales de Edge
  if (nombre.includes('online')) p += 30
  if (nombre.includes('google')) p += 20
  if (nombre.includes('premium') || nombre.includes('enhanced') || nombre.includes('mejorada')) p += 25
  if (NOMBRES_AMABLES.some((n) => nombre.includes(n))) p += 6
  if (nombre.includes('microsoft')) p += 4
  if (!v.localService) p += 3
  return p
}

function elegirVoz() {
  if (!sintesis) return
  const voces = sintesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith('es'))
  voz = voces.sort((a, b) => puntaje(b) - puntaje(a))[0] ?? null
}

if (sintesis) {
  elegirVoz()
  sintesis.addEventListener?.('voiceschanged', elegirVoz)
}

/** Los navegadores móviles solo permiten audio tras un toque: se llama desde el botón de jugar. */
export function desbloquearVoz() {
  if (!sintesis) return
  const u = new SpeechSynthesisUtterance(' ')
  u.volume = 0
  sintesis.speak(u)
}

export function silenciar() {
  sintesis?.cancel()
  useHabla.setState({ activa: false })
}

/**
 * Dice el texto y resuelve al terminar (o enseguida si no hay voz). Nunca rechaza.
 * Con subtitulo: false el globo conserva la frase anterior (se usa al nombrar cada carta,
 * para que la pregunta siga escrita mientras la voz recorre las cartas).
 */
export function decir(texto: string, { subtitulo = true }: { subtitulo?: boolean } = {}): Promise<void> {
  const limpio = texto.trim()
  if (!limpio) return Promise.resolve()
  const enPantalla = subtitulo ? limpio : useHabla.getState().texto
  useHabla.setState({ texto: enPantalla, activa: true })
  const estimado = 900 + limpio.length * 65
  if (!sintesis || !useAjustes.getState().sonido) {
    // Sin voz o en silencio: el subtítulo se queda un tiempo razonable para leerlo
    return new Promise((r) =>
      setTimeout(() => {
        useHabla.setState((s) => (s.texto === enPantalla ? { activa: false } : s))
        r()
      }, Math.min(estimado, subtitulo ? 2600 : 1300)),
    )
  }
  return new Promise((resolve) => {
    let hecho = false
    const fin = () => {
      if (hecho) return
      hecho = true
      useHabla.setState((s) => (s.texto === enPantalla ? { activa: false } : s))
      resolve()
    }
    sintesis.cancel() // la frase anterior resuelve por su onerror/onend
    // En minúsculas: algunos motores deletrean las palabras cortas en MAYÚSCULAS
    const u = new SpeechSynthesisUtterance(limpio.toLocaleLowerCase('es'))
    u.lang = voz?.lang ?? 'es-419'
    if (voz) u.voice = voz
    u.rate = 0.95 // un poco lento, claro, sin sonar a cámara lenta
    u.pitch = 1.08 // algo más cálido
    u.onend = fin
    u.onerror = fin
    sintesis.speak(u)
    // Algunos Chrome no disparan onend: se resuelve igual tras una estimación generosa
    setTimeout(fin, 2000 + limpio.length * 150)
  })
}

/** Frase de pictos de izquierda a derecha; el hueco "?" no se lee. */
export function textoFrase(pictos: Picto[]) {
  return pictos
    .filter((p) => p.id !== '?')
    .map((p) => p.label)
    .join(' ')
}
