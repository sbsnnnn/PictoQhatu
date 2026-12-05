import { useState } from 'react'
import { Galeria } from './arte/Galeria'
import { AvisoConexion } from './features/juego/AvisoConexion'
import { PantallaFinal } from './features/juego/PantallaFinal'
import { PantallaInicio } from './features/juego/PantallaInicio'
import { PantallaJuego } from './features/juego/PantallaJuego'
import { useJuego } from './features/juego/store'
import { nuevoId } from './lib/id'
import { ConfirmarSala, EntradaSala, EsperandoSala, MesaDePareja } from './features/sala/PantallasSala'
import { codigoDemo } from './lib/mockCooperativo'
import { usarMock, useGameSocket } from './lib/socket'

const CLAVE_SALA = 'pictococina.sala'

/** La sala se guarda en la pestaña para que una recarga vuelva al mismo asiento. */
function salaInicial() {
  const deUrl = new URLSearchParams(location.search).get('sala')
  if (deUrl) return deUrl
  try {
    const guardada = sessionStorage.getItem(CLAVE_SALA)
    if (guardada) return guardada
    const nueva = nuevoId()
    sessionStorage.setItem(CLAVE_SALA, nueva)
    return nueva
  } catch {
    return nuevoId()
  }
}

export default function App() {
  const [sala] = useState(salaInicial)
  const [codigo] = useState(() => {
    const parametros = new URLSearchParams(location.search)
    return parametros.get('cooperativa') ?? (usarMock() && parametros.get('coop') === '1' ? codigoDemo.sala : null)
  })
  const [entrada, setEntrada] = useState(false)
  const { enviar } = useGameSocket(codigo ?? sala, !!codigo)
  const vista = useJuego((s) => s.vista)
  const lobby = useJuego((s) => s.lobby)
  const pantalla = useJuego((s) => s.pantalla)
  const cerrada = useJuego((s) => s.cerrada)

  if (new URLSearchParams(location.search).get('galeria') === '1') return <Galeria />
  if (cerrada) return <AvisoConexion motivo={cerrada} cooperativa={!!codigo} />
  if (pantalla === 'final') return <PantallaFinal />
  if (codigo && lobby) return <EsperandoSala sala={lobby} />
  if (codigo && !vista) return <ConfirmarSala />
  if (vista && vista.seat !== vista.turno) return <MesaDePareja />
  if (entrada) return <EntradaSala onVolver={() => setEntrada(false)} />
  if (pantalla === 'juego') return <PantallaJuego enviar={enviar} />
  return <PantallaInicio enviar={enviar} onCooperativa={() => setEntrada(true)} />
}
