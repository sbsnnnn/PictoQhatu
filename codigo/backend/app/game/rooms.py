"""Salas en memoria (un proceso). Solitario = 1 humano + IA."""

import asyncio
import random
import uuid
from dataclasses import dataclass, field
from itertools import product

from backend.app.game.cooperativo import PartidaCooperativa
from backend.app.game.protocol import CodigoSala, Joined
from backend.app.game.session import GameSession, picto

PICTOS_SALA = ("pan", "tomate", "queso", "manzana", "lechuga", "zanahoria")


class SalaOcupada(Exception):
    """La sala ya tiene un humano y el seat_token no coincide."""


@dataclass
class Sala:
    sesion: GameSession
    token: str
    conexion: object = None     # WebSocket que maneja el asiento ahora: gana la última
    expiracion: asyncio.TimerHandle | None = None


@dataclass
class SalaCooperativa:
    codigo: CodigoSala
    tokens: list[str | None] = field(default_factory=lambda: [None, None])
    sockets: list = field(default_factory=lambda: [None, None])
    ausencias: list = field(default_factory=lambda: [None, None])
    suplentes: set[int] = field(default_factory=set)
    lock: asyncio.Lock = field(default_factory=asyncio.Lock)
    partida: PartidaCooperativa | None = None
    expiracion: asyncio.TimerHandle | None = None

    def asiento(self, token):
        if token is not None:
            if token in self.tokens:
                return self.tokens.index(token)
            raise SalaOcupada
        if None not in self.tokens:
            raise SalaOcupada
        i = self.tokens.index(None)
        self.tokens[i] = str(uuid.uuid4())
        return i



class RoomManager:

    def __init__(self, agente, espera_ausencia=60, rng=None):
        self.agente = agente
        self.espera_ausencia = espera_ausencia
        self.rng = rng if rng is not None else random.Random()
        self.cooperativas: dict[str, SalaCooperativa] = {}
        self.salas: dict[str, Sala] = {}

    def join(self, sala_id: str, token: str | None, modo: str = "A"):
        """Devuelve (sala, mensajes). Token válido = reconexión: reenvía lo último pendiente."""
        sala = self.salas.get(sala_id)
        if sala is None:
            sala = Sala(GameSession(self.agente, random.Random(), modo), str(uuid.uuid4()))
            self.salas[sala_id] = sala
            pedido = [sala.sesion.swap] if sala.sesion.swap else []   # modo B solo: la clienta pide primero
            return sala, [
                Joined(seat=sala.sesion.seat, seat_token=sala.token),
                *pedido,
                *sala.sesion.start_round(),
            ]
        if token != sala.token:
            raise SalaOcupada
        if sala.expiracion:
            sala.expiracion.cancel()
        pedido = [sala.sesion.swap] if sala.sesion.swap else []       # en el Modo B, qué pidió la IA
        return sala, [Joined(seat=sala.sesion.seat, seat_token=sala.token), *pedido, sala.sesion.ultimo]

    def nueva_partida_cooperativa(self):
        return PartidaCooperativa(self.agente, random.Random(self.rng.getrandbits(128)))

    def crear_cooperativa(self):
        libres = [p for p in product(PICTOS_SALA, repeat=3) if "-".join(p) not in self.cooperativas]
        if not libres:
            raise SalaOcupada
        pictos = self.rng.choice(libres)
        id_ = "-".join(pictos)
        sala = SalaCooperativa(CodigoSala(sala=id_, codigo=[picto(p) for p in pictos]))
        self.cooperativas[id_] = sala
        self.programar_expiracion(id_, sala)
        return sala.codigo

    def programar_expiracion(self, id_, sala):
        cooperativa = isinstance(sala, SalaCooperativa)
        registro = self.cooperativas if cooperativa else self.salas

        def expirar():
            vacia = not any(sala.sockets) if cooperativa else sala.conexion is None
            if vacia and registro.get(id_) is sala:
                registro.pop(id_)

        if sala.expiracion:
            sala.expiracion.cancel()
        sala.expiracion = asyncio.get_running_loop().call_later(self.espera_ausencia, expirar)
