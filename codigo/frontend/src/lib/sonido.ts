// Efectos de sonido cortos generados con WebAudio (sin archivos ni descargas). Si falla, se ignora.
import { useAjustes } from './ajustes'

let ctx: AudioContext | null = null

function nota(frecuencia: number, inicio: number, duracion: number, tipo: OscillatorType = 'triangle', volumen = 0.22) {
  const c = ctx!
  const t = c.currentTime + inicio
  const osc = c.createOscillator()
  const vol = c.createGain()
  osc.type = tipo
  osc.frequency.value = frecuencia
  vol.gain.setValueAtTime(0.0001, t)
  vol.gain.exponentialRampToValueAtTime(volumen, t + 0.02)
  vol.gain.exponentialRampToValueAtTime(0.0001, t + duracion)
  osc.connect(vol).connect(c.destination)
  osc.start(t)
  osc.stop(t + duracion + 0.03)
}

function tocar(f: () => void) {
  if (!useAjustes.getState().sonido) return
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
    f()
  } catch {
    /* sin audio: el acierto ya se ve con color, ícono y movimiento */
  }
}

/** Un ingrediente cae en el plato: "plop" suave. */
export const sonarCaida = () =>
  tocar(() => {
    nota(420, 0, 0.12, 'sine', 0.25)
    nota(280, 0.05, 0.14, 'sine', 0.2)
  })

/** Acierto: dos notas que suben. */
export const sonarAcierto = () =>
  tocar(() => {
    nota(660, 0, 0.18)
    nota(880, 0.12, 0.22)
  })

/** "Casi": una nota amable que baja un poco, nunca un zumbido. */
export const sonarCasi = () =>
  tocar(() => {
    nota(440, 0, 0.18, 'sine', 0.16)
    nota(370, 0.14, 0.24, 'sine', 0.14)
  })

/** Paso importante: arpegio corto. */
export const sonarLogro = () =>
  tocar(() => {
    ;[523, 659, 784].forEach((f, i) => nota(f, i * 0.1, 0.22))
  })

/** Plato terminado: fanfarria alegre. */
export const sonarFanfarria = () =>
  tocar(() => {
    ;[523, 659, 784, 1047].forEach((f, i) => nota(f, i * 0.12, 0.28))
    nota(784, 0.5, 0.2)
    nota(1047, 0.62, 0.55, 'triangle', 0.26)
  })

/** Toque de botón. */
export const sonarClic = () => tocar(() => nota(600, 0, 0.07, 'sine', 0.14))
