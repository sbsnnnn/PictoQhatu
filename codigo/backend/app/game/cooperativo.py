"""Coordina dos pedidos y reutiliza los tramos del modo solitario."""

from backend.app.game.protocol import (
    Answer,
    Confirm,
    Contadores,
    Error,
    Feedback,
    GameOver,
    Help,
    Hint,
    Partner,
    RoleSwap,
    Round,
    Summary,
    Tap,
    Vista,
)
from backend.app.game.session import GameSession, a_option, option_id, picto
from ia_models.agent.id3 import ordenar_por_ganancia, platos_compatibles
from ia_models.env.catalogo import PLATOS


class PartidaCooperativa:
    def __init__(self, agente, rng):
        self.agente = agente
        self.rng = rng
        self.cliente = 0
        self.numero = 1
        self.contadores = [Contadores(turnos=0, ayudas=0, errores=0) for _ in range(2)]
        self.terminado = None
        self.solucion = None
        self._pedido_nuevo()

    def _pedido_nuevo(self):
        self.juego = GameSession(self.agente, self.rng)
        self.plato = None
        self.etapa = "pedir"
        self.piezas = []
        self.entender_turno = 0
        self.ayudas_entender = 0
        self.pendiente = self.juego.start_round()[0]

    @property
    def activo(self):
        return self.cliente if self.etapa in ("pedir", "confirmar") else 1 - self.cliente

    def rol(self, jugador):
        return "cliente" if jugador == self.cliente else "vendedor"

    def vista(self, jugador):
        return Vista(seat=self.rol(jugador), turno=self.rol(self.activo), etapa=self.etapa,
                     phase=self.juego.env.f if self.etapa == "cocinar" else 1,
                     plato=picto(self.plato) if self.etapa in ("confirmar", "cocinar") else None,
                     piezas=list(self.piezas),
                     pedido=self.numero)

    def reconectar(self, jugador):
        if self.terminado:
            return [self.terminado]
        return [self.vista(jugador), *([self.pendiente] if jugador == self.activo else [])]

    def _contar(self, jugador, *, turnos=0, ayudas=0, errores=0):
        c = self.contadores[jugador]
        self.contadores[jugador] = Contadores(
            turnos=c.turnos + turnos, ayudas=c.ayudas + ayudas, errores=c.errores + errores,
        )

    def _entender(self, confirmacion):
        """El paso receptivo usa ID3 sobre el pedido y los platos. Su estado no se entrenó en Q."""
        self.etapa = "entender"
        self.plato = confirmacion.prompt[-1].id
        ingredientes = list(self.juego.env.I)
        banco = list(PLATOS)
        compatibles = set(platos_compatibles(ingredientes))
        ranking = [ing for ing, _ in ordenar_por_ganancia(banco, ingredientes)]
        otros = [p for p in banco if p != self.plato]
        otros.sort(key=lambda p: (p in compatibles, *(ing in PLATOS[p]["ingredientes"] for ing in ranking)),
                   reverse=True)
        opciones = [self.plato, *otros[:3]]
        self.rng.shuffle(opciones)
        atributos = ordenar_por_ganancia(opciones, ranking)
        self.atributo = next((ing for ing, ganancia in atributos if ganancia), None)
        self.pendiente = Round(seat="vendedor", phase=1, turn=0, etapa="entender",
                               prompt=[picto("QUIERO"), *(picto(ing) for ing in ingredientes)],
                               options=[a_option(p) for p in opciones])

    def _pista_entender(self):
        self.ayudas_entender += 1
        self._contar(self.activo, ayudas=1)
        if self.ayudas_entender == 1 and self.atributo:
            pista = Hint(action="a5", kind="atributo", speech=f"Lleva {picto(self.atributo).label.lower()}.")
        else:
            pista = Hint(action="a2", kind="resaltar", target=self.plato)
        previas = self.pendiente.pistas
        previa = self.pendiente.hint
        if previa and previa.kind == "atributo":
            previas = [previa]
        self.pendiente = self.pendiente.model_copy(update={
            "turn": self.entender_turno, "hint": pista, "pistas": previas,
        })
        return self.pendiente

    def _cocinar(self):
        self.etapa = "cocinar"
        self.juego = GameSession(self.agente, self.rng, "B", plato=self.plato)
        self.piezas = []
        self.pendiente = self.juego.start_round()[0]

    def _cerrar_pedido(self, mensaje):
        if not mensaje.victory:
            self.solucion = mensaje.summary
        if self.numero == 1:
            self.numero = 2
            self.cliente = 1 - self.cliente
            self._pedido_nuevo()
            return {
                i: [RoleSwap(seat=self.rol(i), order=[]), *self.reconectar(i)] for i in range(2)
            }
        totales = {k: sum(getattr(c, k) for c in self.contadores) for k in ("turnos", "ayudas", "errores")}
        resumen = self.solucion or mensaje.summary
        self.terminado = GameOver(
            victory=self.solucion is None,
            summary=Summary(**totales, plato=resumen.plato, solucion=resumen.solucion),
            jugadores={"1": self.contadores[0], "2": self.contadores[1]},
        )
        return {0: [self.terminado], 1: [self.terminado]}

    def actuar(self, jugador, mensaje, *, suplencia=False):
        salida = {0: [], 1: []}
        propio, pareja = salida[jugador], salida[1 - jugador]
        if self.terminado or jugador != self.activo:
            propio.append(Error(message="Ahora es el turno de tu compañero"))
            return salida

        if self.etapa == "entender":
            if isinstance(mensaje, Help):
                propio.append(self._pista_entender())
                return salida
            opciones = {o.id for o in self.pendiente.options}
            if not isinstance(mensaje, Tap) or mensaje.option_id not in opciones:
                propio.append(Error(message="Elige un plato de la ronda"))
                return salida
            ok = mensaje.option_id == self.plato
            self.entender_turno += 1
            if not suplencia:
                self._contar(jugador, turnos=1, errores=int(not ok))
            propio.append(Feedback(ok=ok, npc=[picto("SI" if ok else "NO")], option_id=mensaje.option_id))
            pareja.append(Partner(option_id=mensaje.option_id, ok=ok))
            if not ok and self.entender_turno < 30:
                propio.append(self._pista_entender())
                return salida
            self.etapa = "confirmar"
            self.pendiente = Confirm(prompt=[picto("QUIERO"), picto(self.plato)])
        elif self.etapa == "confirmar":
            if not isinstance(mensaje, Answer):
                propio.append(Error(message="Confirma el pedido con sí o no"))
                return salida
            if mensaje.value == "SI":
                self._cocinar()
            else:
                self._pedido_nuevo()
        else:
            if isinstance(mensaje, Help):
                propio.extend(self.juego.help())
                if isinstance(propio[-1], Round):
                    self.pendiente = propio[-1]
                return salida
            if not isinstance(mensaje, Tap):
                propio.append(Error(message="Toca una carta del turno"))
                return salida
            ronda = self.pendiente
            env = self.juego.env
            previos = (env.turno, env.ayudas, env.errores)
            msgs = self.juego.submit(mensaje.option_id, mensaje.ms)
            if not msgs or not isinstance(msgs[0], Feedback):
                propio.extend(msgs)
                return salida
            if not suplencia:
                self._contar(jugador, turnos=env.turno - previos[0], ayudas=env.ayudas - previos[1],
                             errores=env.errores - previos[2])
            feedback, siguiente = msgs[0], msgs[-1]
            pieza = None
            if feedback.ok:
                pieza = next(o for o in ronda.options if o.id == mensaje.option_id)
                if ronda.phase == 2 and pieza.id != "MEZCLAR":
                    pieza = a_option((ronda.prompt[0].id, pieza.id))
                self.piezas.append(pieza)
            propio.append(feedback)
            pareja.append(Partner(option_id=mensaje.option_id, ok=feedback.ok, pieza=pieza))
            if isinstance(siguiente, Confirm):
                self._entender(siguiente)
            elif isinstance(siguiente, GameOver):
                for i, eventos in self._cerrar_pedido(siguiente).items():
                    salida[i].extend(eventos)
                return salida
            elif ronda.phase != siguiente.phase:
                self.piezas = []
                self.pendiente = siguiente
            else:
                self.pendiente = siguiente
                propio.append(siguiente)
                return salida
        for i in range(2):
            salida[i].extend(self.reconectar(i))
        return salida

    def intencion_ia(self):
        """Jugada del asiento ausente con la lógica de pedir y preparar del solitario."""
        if self.etapa == "entender":
            return Tap(type="tap", option_id=self.plato, ms=0)
        if self.etapa == "confirmar":
            return Answer(type="answer", value="SI")
        ronda = self.juego.ronda
        indice = min(ronda["correctas"])
        return Tap(type="tap", option_id=option_id(ronda["opciones"][indice]), ms=0)
