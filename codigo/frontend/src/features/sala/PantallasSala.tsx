import { useEffect, useState, type ReactNode } from 'react'
import { useReducedMotion } from 'motion/react'
import { Personaje } from '../../arte/Personaje'
import { destinoVuelo, duracionUltima, Mesa } from '../../arte/Mesa'
import { BotonRepetir } from '../../components/Botones'
import { PictoMini } from '../../components/PictoMini'
import { DURACION_VUELO, Vuelo } from '../../components/Vuelo'
import { codigoDemo, pictosSalaMock } from '../../lib/mockCooperativo'
import type { CodigoSala, Picto } from '../../lib/protocol'
import { nuevaPartida, usarMock } from '../../lib/socket'
import { decir, desbloquearVoz } from '../../lib/tts'
import { piezaDe, useJuego } from '../juego/store'

const boton = 'min-h-24 rounded-tarjeta border-4 border-borde px-4 py-2 text-xl font-bold shadow-suave-sm'

function Marco({ titulo, voz = titulo, children }: { titulo: string; voz?: string; children: ReactNode }) {
  useEffect(() => { void decir(voz) }, [voz])
  return (
    <main className="fondo-cocina grid min-h-dvh place-items-center px-3 py-4">
      <section className="grid w-full max-w-2xl gap-4 rounded-tarjeta border-4 border-borde bg-superficie p-4 text-center shadow-suave sm:p-6">
        <h1 className="font-titulo text-3xl font-black sm:text-4xl">{titulo}</h1>
        {children}
        <BotonRepetir onClick={() => { desbloquearVoz(); void decir(voz) }} className="mx-auto min-w-24" />
      </section>
    </main>
  )
}

function abrirSala(sala: string) {
  const url = new URL(location.href)
  url.searchParams.set('cooperativa', sala)
  location.assign(url)
}

export function EntradaSala({ onVolver }: { onVolver: () => void }) {
  const [opciones, setOpciones] = useState<Picto[] | null>(null)
  const [pedirCodigo, setPedirCodigo] = useState(false)
  const [elegidos, setElegidos] = useState<Picto[]>([])
  const [creando, setCreando] = useState(false)
  const [error, setError] = useState('')
  const mock = usarMock()

  async function crear() {
    if (creando) return
    setCreando(true)
    setError('')
    try {
      const sala = mock ? codigoDemo : await fetch('/api/salas', { method: 'POST' }).then((r) => {
        if (!r.ok) throw Error()
        return r.json() as Promise<CodigoSala>
      })
      abrirSala(sala.sala)
    } catch {
      setError('No pudimos abrir una sala. Toca Crear sala para intentarlo otra vez.')
      setCreando(false)
    }
  }

  async function unirse() {
    setPedirCodigo(true)
    setError('')
    try {
      setOpciones(mock ? pictosSalaMock : await fetch('/api/catalogo').then(async (r) => {
        if (!r.ok) throw Error()
        return (await r.json() as { codigo_sala: Picto[] }).codigo_sala
      }))
    } catch {
      setPedirCodigo(false)
      setError('No pudimos cargar los pictogramas. Toca Unirme para intentarlo otra vez.')
    }
  }

  function tocar(p: Picto) {
    if (elegidos.length >= 3) return
    setElegidos([...elegidos, p])
    void decir(p.label)
  }

  return (
    <Marco titulo={pedirCodigo ? 'Código de la sala' : 'Con un amigo'}
      voz={pedirCodigo ? 'Toca los tres pictogramas del código en orden.' : 'Crea una sala o únete con los pictogramas de tu amigo.'}>
      {error && <p role="status" className="font-bold">{error}</p>}
      {pedirCodigo ? (
        <>
          <ol className="mx-auto flex max-w-full justify-center gap-2" aria-label="Código elegido">
            {Array.from({ length: 3 }, (_, i) => (
              <li key={i} className="grid h-24 w-24 place-items-center rounded-tarjeta border-2 border-dashed border-borde">
                {elegidos[i] && (
                  <button type="button" className="grid size-24 place-items-center rounded-tarjeta" aria-label={`Quitar ${elegidos[i].label} del lugar ${i + 1}`}
                    onClick={() => setElegidos(elegidos.filter((_, j) => j !== i))}>
                    <PictoMini picto={elegidos[i]} className="w-16" />
                  </button>
                )}
              </li>
            ))}
          </ol>
          {opciones ? (
            <div className="mx-auto grid grid-cols-3 gap-2 sm:grid-cols-6">
              {opciones.map((p) => (
                <button type="button" key={p.id} data-codigo={p.id} aria-label={p.label} onClick={() => tocar(p)}
                  disabled={elegidos.length === 3} className="grid size-24 place-items-center rounded-tarjeta border-4 border-borde bg-superficie">
                  <PictoMini picto={p} className="w-16" />
                </button>
              ))}
            </div>
          ) : <p role="status">Cargando pictogramas…</p>}
          <button type="button" className={`${boton} bg-primario text-white disabled:border-borde disabled:bg-fondo2 disabled:text-texto`}
            disabled={elegidos.length !== 3} onClick={() => abrirSala(elegidos.map((p) => p.id).join('-'))}>Entrar a la sala</button>
        </>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          <button type="button" className={`${boton} bg-primario text-white`} onClick={() => void crear()} disabled={creando}>
            {creando ? 'Creando sala…' : 'Crear sala'}
          </button>
          <button type="button" className={boton} onClick={() => void unirse()}>Unirme</button>
        </div>
      )}
      <button type="button" className={boton} onClick={pedirCodigo ? () => { setPedirCodigo(false); setElegidos([]) } : onVolver}>Volver</button>
    </Marco>
  )
}

export function ConfirmarSala() {
  return <Marco titulo="Entrando a la sala"><button type="button" className={boton} onClick={nuevaPartida}>Volver al inicio</button></Marco>
}

export function EsperandoSala({ sala }: { sala: CodigoSala }) {
  const codigo = sala.codigo.map((p) => p.label).join(', ')
  return (
    <Marco titulo="Esperando a tu compañero" voz={`Esperando a tu compañero. El código de la sala es ${codigo}.`}>
      <ol className="mx-auto flex justify-center gap-2" aria-label="Código de la sala">
        {sala.codigo.map((p, i) => <li key={i} className="w-24 rounded-tarjeta border-4 border-borde bg-superficie p-1"><PictoMini picto={p} /></li>)}
      </ol>
      <p className="text-lg font-bold">Muéstrale estos tres pictogramas.</p>
      <button type="button" className={boton} onClick={nuevaPartida}>Volver al inicio</button>
    </Marco>
  )
}

export function MesaDePareja() {
  const vista = useJuego((s) => s.vista)!
  const pareja = useJuego((s) => s.pareja)
  const reducir = useReducedMotion() ?? false
  const [aterrizo, setAterrizo] = useState(pareja && reducir ? pareja : null)
  const piezas = vista.piezas.map((p) => piezaDe(p))
  const plato = vista.phase > 1 ? vista.plato?.id ?? null : null
  const ultima = pareja?.pieza ? piezaDe(pareja.pieza) : null
  const destino = !reducir && ultima && pareja !== aterrizo ? destinoVuelo(plato, piezas) : null
  const duracion = duracionUltima(plato, piezas)

  useEffect(() => {
    if (!pareja?.pieza) return
    const t = setTimeout(() => useJuego.getState().terminarFeedback(), reducir ? 180 : DURACION_VUELO + duracion + 200)
    return () => clearTimeout(t)
  }, [pareja, duracion, reducir])

  const titulo = {
    pedir: 'Mira cómo pide tu compañero',
    entender: 'Tu compañero está leyendo el pedido',
    confirmar: 'Tu compañero está confirmando el pedido',
    cocinar: 'Mira cómo cocina tu compañero',
  }[vista.etapa]

  return (
    <Marco titulo={titulo} voz={`${titulo}. ${vista.seat === 'cliente' ? 'Ahora tú pides.' : 'Ahora tú cocinas.'}`}>
      <p className="text-lg font-bold">{vista.seat === 'cliente' ? 'Tu rol es pedir' : 'Tu rol es cocinar'}</p>
      <Personaje rol={vista.turno === 'cliente' ? 'cliente' : 'cocinera'} animo="neutral" hablando={false} className="mx-auto h-24" />
      <Mesa plato={plato} piezas={destino ? piezas.slice(0, -1) : piezas} completo={false} reducir={reducir} className="mx-auto h-[38dvh] max-w-full" />
      <div className="mx-auto h-24 w-24">
      {pareja?.pieza && (
        <div className="mx-auto w-20" key={piezas.length} data-opcion={pareja.option_id}>
          <span data-arte className="block"><PictoMini picto={pareja.pieza.pictos.at(-1)!} /></span>
          {destino && <Vuelo opcionId={pareja.option_id} picto={ultima?.ing ?? ultima?.accion ?? 'MEZCLAR'} destino={destino} onAterriza={() => setAterrizo(pareja)} />}
        </div>
      )}
      </div>
    </Marco>
  )
}
