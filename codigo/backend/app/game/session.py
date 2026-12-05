"""GameSession: el bucle pull del MVP (jugar_partida) partido en eventos (CLAUDE §10).

El entorno es el del MVP, intacto. Cada método recibe una intención del jugador
y devuelve la lista de mensajes del protocolo que hay que enviar.
"""

import logging
import random
from pathlib import Path
from typing import NamedTuple

import numpy as np

from backend.app.game.protocol import (
    Atributo,
    Confirm,
    Error,
    Feedback,
    GameOver,
    Hint,
    Option,
    PhaseChange,
    Picto,
    RoleSwap,
    Round,
    Summary,
)
from ia_models.agent.astar import astar_plan
from ia_models.agent.id3 import platos_compatibles
from ia_models.agent.q_learning import AgenteQ
from ia_models.agent.regla_fija import AgenteReglaFija
from ia_models.env.catalogo import FRASE_CATEGORIA, PICTOS, PLATOS, texto
from ia_models.env.entorno import EntornoPictoCocina, indice_estado, orden_ingredientes

log = logging.getLogger(__name__)

class Tramo(NamedTuple):
    """Un tramo de la partida: con qué asiento se juega y de qué fase a qué fase del entorno."""
    nombre: str
    seat: str
    desde: int
    hasta: int


# pedir:    el jugador elige libre los ingredientes (sin ayudas); ID3 deduce el plato y se confirma con SÍ/NO
# preparar: Pica le enseña a preparar el plato confirmado paso a paso (Fase 2) y luego lo hace sin guía (Fase 3)
# cocinar:  junta los ingredientes del plato en el orden que da la IA (Fase 1 con plato conocido, orden A*),
#           lo prepara con guía (Fase 2) y luego sin guía (Fase 3, A*)
# En la preparación y al juntar, AYUDA está siempre disponible.
PEDIR = Tramo("pedir", "cliente", 1, 1)
PREPARAR = Tramo("preparar", "vendedor", 2, 3)
COCINAR = Tramo("cocinar", "vendedor", 1, 3)
# A: Yo pido · B: Yo cocino. El plato que se prepara es siempre el pedido: el confirmado (A) o el de la clienta (B)
MODOS = {"A": [PEDIR, PREPARAR], "B": [COCINAR]}
MAX_MS = 600_000
HUECO = Picto(id="?", label="?", img="")        # casilla vacía de [QUIERO] + [ ? ]
TIPO_HINT = {1: "repetir", 2: "resaltar", 3: "reducir", 4: "mostrar", 5: "atributo"}
# Cuánto revela cada ayuda (mismo orden que su costo en el entorno): repetir < pista de color o categoría
# < resaltar < dejar dos < mostrar la respuesta. Cada toque de AYUDA da una más fuerte que las ya dadas.
FUERZA = {1: 0, 5: 1, 2: 2, 3: 3, 4: 4}


def cargar_agente(ruta: Path):
    """Tabla Q de solo lectura (epsilon = 0); sin archivo, la regla fija."""
    if not Path(ruta).exists():
        log.warning("No existe %s: se usa AgenteReglaFija", ruta)
        return AgenteReglaFija()
    agente = AgenteQ()
    agente.q = np.load(ruta)
    agente.epsilon = 0.0
    return agente


def picto(id_: str) -> Picto:
    p = PICTOS[id_]
    # ?v=: si se cambia el picto de ARASAAC, la URL cambia y el navegador no usa la imagen vieja de su caché
    return Picto(id=id_, label=p["etiqueta"], img=f"{p['img']}?v={p['arasaac_id']}")


def option_id(op) -> str:
    """"pan" | "MEZCLAR" | "CORTAR:manzana" (tarjeta de paso)."""
    if isinstance(op, tuple):
        accion, ing = op
        return accion if ing is None else f"{accion}:{ing}"
    return op


def a_option(op) -> Option:
    ids = [x for x in op if x is not None] if isinstance(op, tuple) else [op]
    return Option(id=option_id(op), label=texto(op), pictos=[picto(x) for x in ids])


class GameSession:

    def __init__(self, agente, rng: random.Random, modo: str = "A"):
        self.agente = agente
        self.rng = rng
        self.tramos = MODOS.get(modo, MODOS["A"])
        self.tramo = 0
        self.env = EntornoPictoCocina(rng)
        self.estado = "ronda"            # "ronda" | "confirm" | "fin"
        self.ronda = None
        self.a = 0
        self.previas = []                # ayudas anteriores de este paso que siguen activas en la ronda
        self.pistas = []                 # ayudas que quedan para el próximo turno del mismo paso (tras un error)
        self.ayudas_turno = 0            # toques de AYUDA en el turno actual
        self.a_inicial = 0               # ayuda que eligió el agente al empezar el turno
        self.ultimo = None               # último Round / Confirm / GameOver (reconexión)
        self.swap = None                 # RoleSwap al entrar a la cocina: al reconectar se reenvía el pedido
        self.pedido = None               # plato confirmado en el tramo "pedir"
        self._totales = [0, 0, 0]        # turnos, ayudas, errores de los entornos ya cerrados
        self._rng_estado = None
        if self.tramos[0] is not PEDIR:              # modo B solo: la clienta pide un plato al azar
            self._entrar_cocina(rng.choice(list(PLATOS)))

    @property
    def tramo_actual(self):
        return self.tramos[self.tramo]

    @property
    def seat(self):
        return self.tramo_actual.seat

    def _entrar_cocina(self, plato):
        """Empieza el tramo de cocina con `plato`: juntar ingredientes (cocinar) o preparar guiado (aprender)."""
        self.env = EntornoPictoCocina.para_plato(self.rng, plato, self.tramo_actual.desde)
        self.pistas = []
        self.swap = RoleSwap(seat=self.seat, order=[picto("QUIERO"), picto(plato)])

    # --------------------------------------------------------------
    # Eventos
    # --------------------------------------------------------------
    def start_round(self):
        # Al pedir, el niño elige libre: no hay ayudas (a0). En la cocina el agente elige la ayuda
        self.a = 0 if self.tramo_actual is PEDIR else self.agente.elegir(self.env.estado_reducido())
        # Lo que ya ayudó en este paso no se quita: si el agente elige otra ayuda, se suma a esas
        self.previas = [p for p in self.pistas if p != self.a]
        self.ayudas_turno = 0
        self.a_inicial = self.a
        self._rng_estado = self.rng.getstate()     # foto: help() rearma el mismo tablero
        self.ronda = self.env.nueva_ronda(self.a, self.previas)
        return [self._round()]

    def help(self):
        """Botón AYUDA: una ayuda MÁS FUERTE que todas las de este turno, sumada a ellas (no las reemplaza).
        Entre las más fuertes elige la tabla Q (la de mayor valor en el estado actual)."""
        if self.estado != "ronda":
            return [Error(message="Ahora no se puede pedir ayuda")]
        if self.tramo_actual is PEDIR:
            return [Error(message="Al pedir se elige libre: no hay ayudas")]
        previas = self.previas + ([self.a] if self.a else [])
        for a in self._ayudas_mas_fuertes(previas):
            self.rng.setstate(self._rng_estado)    # solo _ronda_faseX consume RNG: mismo tablero
            ronda = self.env.nueva_ronda(a, previas)
            if a == 5 and ronda["pista_atributo"] is None:
                continue                           # ni el color ni la categoría distinguen la respuesta
            self.previas, self.a, self.ronda = previas, a, ronda
            break
        self.ayudas_turno += 1
        return [self._round()]

    def submit(self, opcion: str, ms: int):
        if self.estado != "ronda":
            return [Error(message="Ahora no se puede tocar una opción")]
        ids = [option_id(op) for op in self.ronda["opciones"]]
        if opcion not in ids:
            return []                              # toque cruzado con una ronda vieja (a3)
        ms = min(max(ms, 0), MAX_MS)
        # Cada ayuda dada en el turno cuenta (estado h y resumen); paso() ya cuenta la última
        self.env.sumar_ayudas(self.ayudas_turno + bool(self.a_inicial) - bool(self.a))
        _, info = self.env.paso(self.ronda, self.a, ids.index(opcion), ms / 1000)
        # Acierto: el paso cambia y las ayudas se apagan. Error: las ayudas de este paso siguen en el próximo turno
        # (repetir no queda: no es una pista que se vea)
        activas = self.previas + [self.a]
        self.pistas = [] if info["acierto"] else list(dict.fromkeys(a for a in activas if a not in (0, 1)))
        msgs = [Feedback(ok=info["acierto"], npc=[picto("SI" if info["acierto"] else "NO")],
                         option_id=opcion)]
        env, tramo = self.env, self.tramo_actual
        if tramo is PEDIR:
            if info["cambio_fase"] and env.f == 2:
                return msgs + self._confirmar(env.d)
            if env.terminado:
                return msgs + self._confirmar(platos_compatibles(env.I)[0])
        elif env.terminado:
            return msgs + [self._game_over()]
        elif info["cambio_fase"]:
            msgs.append(PhaseChange(phase=env.f))
        return msgs + self.start_round()

    def answer(self, valor: str):
        if self.estado != "confirm":
            return [Error(message="No hay ninguna pregunta pendiente")]
        self.estado = "ronda"
        if valor == "SI" and self.tramo + 1 >= len(self.tramos):
            return [self._game_over(victoria=True)]    # un modo que solo pidiera cerraría aquí
        if valor == "SI":                              # se cocina el MISMO plato que se confirmó
            self.tramo += 1
            self._entrar_cocina(self.pedido)
            return [self.swap] + self.start_round()
        self.env = EntornoPictoCocina(self.rng)    # [NO]: el pedido se reinicia, no cuenta error
        self.pistas = []
        return [Feedback(ok=True, npc=[picto("SI")])] + self.start_round()

    # --------------------------------------------------------------
    # Ayudas y cierre de tramos
    # --------------------------------------------------------------
    def _ayudas_mas_fuertes(self, previas):
        """Las ayudas más fuertes que todas las `previas`, de mejor a peor según Q[s] (empate: la más suave).
        Sin tabla Q (regla fija), de la más suave a la más fuerte. Si ya se mostró la respuesta (a4), se repite a4."""
        tope = max((FUERZA[a] for a in previas), default=-1)
        candidatas = [a for a in range(1, 6) if FUERZA[a] > tope] or [4]
        q = getattr(self.agente, "q", None)
        if q is None:
            return sorted(candidatas, key=FUERZA.get)
        fila = q[indice_estado(self.env.estado_reducido())]
        return sorted(candidatas, key=lambda a: (-fila[a], FUERZA[a]))

    def _cerrar_entorno(self):
        env = self.env
        self._totales = [self._totales[0] + env.turno, self._totales[1] + env.ayudas,
                         self._totales[2] + env.errores]

    def _confirmar(self, plato):
        self._cerrar_entorno()
        self.pedido = plato
        self.estado = "confirm"
        self.ultimo = Confirm(prompt=[picto("QUIERO"), picto(plato)])
        return [self.ultimo]

    def _game_over(self, victoria=None):
        self._cerrar_entorno()
        self.estado = "fin"
        env, plato = self.env, self.env.d
        victoria = env.victoria if victoria is None else victoria
        pasos = PLATOS[plato]["pasos"]
        solucion = [] if victoria else [a_option(pasos[i]) for i in astar_plan(plato)]
        turnos, ayudas, errores = self._totales
        self.ultimo = GameOver(victory=victoria, summary=Summary(
            turnos=turnos, ayudas=ayudas, errores=errores, plato=picto(plato), solucion=solucion))
        return self.ultimo

    # --------------------------------------------------------------
    # Entorno -> protocolo
    # --------------------------------------------------------------
    def _prompt(self):
        env = self.env
        if env.f == 1 and env.reunir:                # la lista de lo que hay que juntar, en el orden de la receta
            return [picto(x) for x in orden_ingredientes(env.d)]
        if env.f == 1:
            return [picto("QUIERO"), HUECO]
        if env.f == 2:
            return [picto(x) for x in PLATOS[env.d]["pasos"][env.k] if x is not None]
        return [picto("PREPARAR"), picto(env.d)]

    def _hint(self, accion, prompt):
        if accion == 0:
            return None
        ronda, nombre_accion = self.ronda, f"a{accion}"
        decir = " ".join(p.label for p in prompt if p is not HUECO)
        objetivo = option_id(ronda["opciones"][ronda["objetivo"]])
        if accion in (2, 4):
            return Hint(action=nombre_accion, kind=TIPO_HINT[accion], target=objetivo)
        if accion == 5 and ronda["pista_atributo"] is not None:
            nombre, valor = ronda["pista_atributo"]
            frase = "Es de color " + valor.upper() if nombre == "color" else "Es " + FRASE_CATEGORIA[valor]
            return Hint(action=nombre_accion, kind="atributo", speech=frase,
                        attribute=Atributo(name=nombre, value=valor))
        if accion == 3:
            return Hint(action=nombre_accion, kind="reducir")
        return Hint(action=nombre_accion, kind="repetir", speech=decir)   # a1, o a5 sin atributo útil

    def _round(self):
        prompt = self._prompt()
        self.ultimo = Round(seat=self.seat, phase=self.env.f, turn=self.env.turno, prompt=prompt,
                            options=[a_option(op) for op in self.ronda["opciones"]],
                            hint=self._hint(self.a, prompt),
                            pistas=[h for a in self.previas if (h := self._hint(a, prompt)) is not None])
        return self.ultimo
