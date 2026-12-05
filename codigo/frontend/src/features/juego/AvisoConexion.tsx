import { Personaje } from '../../arte/Personaje'
import { nuevaPartida } from '../../lib/socket'

const TEXTO = {
  reemplazada: { titulo: 'Sigues jugando en otra pestaña', detalle: 'Esta partida ahora está abierta en otra ventana.' },
  ocupada: { titulo: 'Esta sala ya tiene un jugador', detalle: 'Empieza una partida nueva para jugar.' },
} as const

export function AvisoConexion({ motivo, cooperativa = false }: { cooperativa?: boolean; motivo: 'reemplazada' | 'ocupada' }) {
  const t = cooperativa && motivo === 'ocupada'
    ? { titulo: 'La sala no está disponible', detalle: 'Revisa el código o crea una sala nueva.' }
    : TEXTO[motivo]
  return (
    <div className="fondo-cocina grid h-dvh place-items-center p-6">
      <div className="flex max-w-lg flex-col items-center gap-4 rounded-tarjeta border-4 border-borde bg-superficie p-6 text-center shadow-suave">
        <Personaje rol="cocinera" animo="pensando" className="h-36" />
        <h1 className="text-3xl font-black">{t.titulo}</h1>
        <p className="text-xl text-suave">{t.detalle}</p>
        <button
          type="button"
          onClick={nuevaPartida}
          className="min-h-20 rounded-full border-4 border-borde bg-primario px-10 font-titulo text-3xl font-black text-white shadow-bloque active:translate-y-1.5 active:shadow-none"
        >
          Partida nueva
        </button>
      </div>
    </div>
  )
}
