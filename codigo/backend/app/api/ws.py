"""WebSocket /ws/{sala}: valida intenciones del cliente y responde con mensajes del protocolo."""

import asyncio

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from pydantic import ValidationError
from starlette.websockets import WebSocketDisconnected

from backend.app.game.protocol import (
    CIERRE_REEMPLAZADA,
    CIERRE_SALA_OCUPADA,
    Answer,
    Error,
    Help,
    Join,
    Joined,
    Lobby,
    Tap,
    mensaje_cliente,
)
from backend.app.game.rooms import SalaOcupada

router = APIRouter()


async def _enviar(ws: WebSocket, msgs):
    for msg in msgs:
        await ws.send_json(msg.model_dump(mode="json"))


async def _cerrar(ws: WebSocket, codigo: int):
    try:
        await ws.close(code=codigo)
    except Exception:            # se cerró justo ahora: no debe frenar el join de la nueva
        pass


@router.websocket("/ws/{sala_id}")
async def ws_sala(ws: WebSocket, sala_id: str):
    await ws.accept()
    rooms = ws.app.state.rooms
    cooperativa = rooms.cooperativas.get(sala_id)
    if cooperativa is not None:
        await _ws_cooperativa(ws, rooms, cooperativa)
        return
    sala = sesion = None
    try:
        while True:
            try:
                texto = await ws.receive_text()
                if sala is not None and sala.conexion is not ws:
                    await _cerrar(ws, CIERRE_REEMPLAZADA)   # otra pestaña tomó el asiento; sin cierre propio
                    return                                  # el cliente lo tomaría como corte y reintentaría
                msg = mensaje_cliente.validate_json(texto)
            except ValidationError:
                await _enviar(ws, [Error(message="Mensaje inválido")])
                continue
            if isinstance(msg, Join) and msg.modo == "C":
                await _enviar(ws, [Error(message="La sala ya no está disponible")])
                await _cerrar(ws, CIERRE_SALA_OCUPADA)
                return
            if isinstance(msg, Join):
                if sesion is not None:
                    respuesta = [Error(message="Ya estás en la sala")]
                else:
                    try:
                        sala, respuesta = rooms.join(sala_id, msg.seat_token, msg.modo)
                    except SalaOcupada:
                        await _enviar(ws, [Error(message="La sala ya tiene un jugador")])
                        await ws.close(code=CIERRE_SALA_OCUPADA)
                        return
                    sesion = sala.sesion
                    anterior, sala.conexion = sala.conexion, ws
                    if anterior is not None:
                        await _cerrar(anterior, CIERRE_REEMPLAZADA)
            elif sesion is None:
                respuesta = [Error(message="Primero envía join")]
            elif isinstance(msg, Tap):
                respuesta = sesion.submit(msg.option_id, msg.ms)
            elif isinstance(msg, Help):
                respuesta = sesion.help()
            elif isinstance(msg, Answer):
                respuesta = sesion.answer(msg.value)
            await _enviar(ws, respuesta)
    except (WebSocketDisconnect, WebSocketDisconnected):   # el 2.º: la cerró otra pestaña al enviar
        pass                     # la sala sigue en memoria: el jugador puede volver con su seat_token
    finally:
        if sala is not None and sala.conexion is ws:
            sala.conexion = None
            rooms.programar_expiracion(sala_id, sala)


async def _repartir(sala, mensajes):
    for i, eventos in mensajes.items():
        conexion = sala.sockets[i]
        if conexion is not None:
            try:
                await _enviar(conexion, eventos)
            except (WebSocketDisconnect, WebSocketDisconnected, RuntimeError):
                # La desconexión se procesa al salir del bucle de su socket.
                pass


async def _avanzar_ia(sala):
    partida = sala.partida
    while partida and not partida.terminado and partida.activo in sala.suplentes:
        jugador = partida.activo
        mensajes = partida.actuar(jugador, partida.intencion_ia(), suplencia=True)
        await _repartir(sala, mensajes)


async def _esperar_ausencia(sala, jugador, espera):
    await asyncio.sleep(espera)
    async with sala.lock:
        if sala.sockets[jugador] is None:
            sala.suplentes.add(jugador)
            if any(sala.sockets):
                await _avanzar_ia(sala)


async def _incorporar(ws, rooms, sala, msg):
    if rooms.cooperativas.get(sala.codigo.sala) is not sala:
        raise SalaOcupada
    i = sala.asiento(msg.seat_token)
    if sala.expiracion:
        sala.expiracion.cancel()
    if sala.ausencias[i]:
        sala.ausencias[i].cancel()
        sala.ausencias[i] = None
    sala.suplentes.discard(i)
    anterior, sala.sockets[i] = sala.sockets[i], ws
    if anterior is not None:
        await _cerrar(anterior, CIERRE_REEMPLAZADA)
    return i


async def _saludar(ws, rooms, sala, i):
    nueva = sala.partida is None and all(sala.tokens)
    if nueva:
        sala.partida = rooms.nueva_partida_cooperativa()
    partida = sala.partida
    rol = partida.rol(i) if partida else ("cliente" if i == 0 else "vendedor")
    await _enviar(ws, [Joined(seat=rol, seat_token=sala.tokens[i])])
    if nueva:
        await _repartir(sala, {j: partida.reconectar(j) for j in range(2)})
        await _avanzar_ia(sala)
    elif partida:
        await _enviar(ws, partida.reconectar(i))
        await _avanzar_ia(sala)
    else:
        await _enviar(ws, [Lobby(**sala.codigo.model_dump(), presentes=1)])


async def _ws_cooperativa(ws, rooms, sala):
    jugador = None
    try:
        while True:
            try:
                msg = mensaje_cliente.validate_json(await ws.receive_text())
            except ValidationError:
                await _enviar(ws, [Error(message="Mensaje inválido")])
                continue
            async with sala.lock:
                if jugador is not None and sala.sockets[jugador] is not ws:
                    return
                if isinstance(msg, Join) and jugador is None and msg.modo == "C":
                    try:
                        jugador = await _incorporar(ws, rooms, sala, msg)
                    except SalaOcupada:
                        await _enviar(ws, [Error(message="La sala está ocupada o ya no está disponible")])
                        await _cerrar(ws, CIERRE_SALA_OCUPADA)
                        return
                    await _saludar(ws, rooms, sala, jugador)
                elif jugador is None or sala.partida is None or isinstance(msg, Join):
                    await _enviar(ws, [Error(message="Espera a que se abra la partida")])
                else:
                    await _repartir(sala, sala.partida.actuar(jugador, msg))
                    await _avanzar_ia(sala)
    except (WebSocketDisconnect, WebSocketDisconnected):
        pass
    finally:
        async with sala.lock:
            if jugador is not None and sala.sockets[jugador] is ws:
                sala.sockets[jugador] = None
                sala.ausencias[jugador] = asyncio.create_task(
                    _esperar_ausencia(sala, jugador, rooms.espera_ausencia),
                )
                if not any(sala.sockets):
                    rooms.programar_expiracion(sala.codigo.sala, sala)
