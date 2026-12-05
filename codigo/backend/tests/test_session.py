import random

import numpy as np

from backend.app.game.protocol import (
    Confirm,
    Error,
    Feedback,
    GameOver,
    PhaseChange,
    RoleSwap,
    Round,
)
from backend.app.game.session import GameSession, cargar_agente, option_id
from ia_models.agent.regla_fija import AgenteReglaFija
from ia_models.env.catalogo import PLATOS
from ia_models.env.entorno import orden_ingredientes


class AgenteStub:
    """Siempre elige `a`; su tabla Q prefiere `mejor` cuando se pide ayuda."""

    def __init__(self, a=0, mejor=3):
        self.a = a
        self.q = np.zeros((162, 6))
        self.q[:, mejor] = 1.0

    def elegir(self, s, explorar=False):
        return self.a


def ids(ronda_msg):
    return [o.id for o in ronda_msg.options]


def correcta(sesion):
    r = sesion.ronda
    return option_id(r["opciones"][min(r["correctas"])])


def incorrecta(sesion):
    r = sesion.ronda
    malas = [i for i in range(len(r["opciones"])) if i not in r["correctas"]]
    return option_id(r["opciones"][(malas or sorted(r["correctas"]))[0]])


def jugar(sesion, elegir, respuesta="SI", max_msgs=500):
    """Juega hasta game_over; devuelve todos los mensajes emitidos."""
    msgs = sesion.start_round()
    todos = list(msgs)
    while not isinstance(msgs[-1], GameOver):
        assert len(todos) < max_msgs
        if isinstance(msgs[-1], Confirm):
            msgs = sesion.answer(respuesta() if callable(respuesta) else respuesta)
        else:
            msgs = sesion.submit(elegir(sesion), 1500)
        todos += msgs
    return todos


def test_yo_pido_confirma_y_prepara_el_mismo_plato_con_y_sin_guia():
    sesion = GameSession(AgenteReglaFija(), random.Random(1))       # modo por omisión: Yo pido
    todos = jugar(sesion, correcta)

    tipos = [type(m) for m in todos]
    assert tipos.index(Confirm) < tipos.index(RoleSwap) < tipos.index(PhaseChange) < tipos.index(GameOver)
    confirm = next(m for m in todos if isinstance(m, Confirm))
    assert confirm.prompt[0].id == "QUIERO" and confirm.prompt[1].id in PLATOS
    pedido = confirm.prompt[1].id
    swap = tipos.index(RoleSwap)
    assert todos[swap].seat == "vendedor"
    assert [p.id for p in todos[swap].order] == ["QUIERO", pedido]      # se cocina lo que se pidió
    assert sesion.env.d == pedido
    pedir = [m for m in todos[:swap] if isinstance(m, Round)]
    assert all(m.seat == "cliente" and m.phase == 1 and m.hint is None for m in pedir)   # pedir: sin ayudas
    # Después de confirmar: la preparación guiada (fase 2) y luego sin guía (fase 3)
    primera = todos[swap + 1]
    paso0 = PLATOS[pedido]["pasos"][0]
    assert isinstance(primera, Round) and primera.seat == "vendedor" and primera.phase == 2
    assert [p.id for p in primera.prompt] == [x for x in paso0 if x is not None]
    assert [m.phase for m in todos if isinstance(m, PhaseChange)] == [3]
    fin = todos[-1]
    assert fin.victory and fin.summary.solucion == [] and fin.summary.plato.id == pedido
    assert fin.summary.turnos == sum(isinstance(m, Feedback) and m.option_id is not None for m in todos)
    assert fin.summary.errores == 0


def test_al_pedir_no_hay_ayudas_ni_tras_un_error():
    sesion = GameSession(AgenteStub(a=4, mejor=4), random.Random(30))
    ronda = sesion.start_round()[-1]
    assert ronda.hint is None and ronda.pistas == []
    assert isinstance(sesion.help()[0], Error)
    siguiente = sesion.submit(incorrecta(sesion), 1000)[-1]
    if isinstance(siguiente, Round):
        assert siguiente.hint is None and siguiente.pistas == []


def test_no_reinicia_a_sin_contar_error():
    sesion = GameSession(AgenteReglaFija(), random.Random(2))
    respuestas = iter(["NO", "SI"])
    todos = jugar(sesion, correcta, respuesta=lambda: next(respuestas))

    i = next(i for i, m in enumerate(todos) if isinstance(m, Confirm))
    fb, ronda = todos[i + 1], todos[i + 2]
    assert isinstance(fb, Feedback) and fb.ok and fb.npc[0].id == "SI" and fb.option_id is None
    assert isinstance(ronda, Round) and ronda.phase == 1 and ronda.turn == 0 and ronda.seat == "cliente"
    assert sum(isinstance(m, Confirm) for m in todos) == 2
    fin = todos[-1]
    assert fin.victory and fin.summary.errores == 0
    assert fin.summary.turnos == sum(isinstance(m, Feedback) and m.option_id is not None for m in todos)


def test_help_conserva_opciones_y_resalta():
    sesion = GameSession(AgenteStub(a=0, mejor=2), random.Random(3), modo="B")
    antes = sesion.start_round()[-1]
    despues = sesion.help()[-1]
    assert antes.hint is None
    assert ids(antes) == ids(despues)
    assert despues.hint.action == "a2" and despues.hint.kind == "resaltar"
    assert despues.hint.target in ids(despues)


def test_help_a3_deja_dos_opciones_de_las_mismas():
    sesion = GameSession(AgenteStub(a=0, mejor=3), random.Random(4), modo="B")
    antes = sesion.start_round()[-1]
    despues = sesion.help()[-1]
    assert despues.hint.action == "a3" and despues.hint.kind == "reducir"
    assert len(despues.options) == 2 and set(ids(despues)) <= set(ids(antes))


def test_help_da_una_ayuda_mas_fuerte_que_la_actual():
    sesion = GameSession(AgenteStub(a=3, mejor=3), random.Random(5), modo="B")
    sesion.start_round()
    ronda = sesion.help()[-1]
    assert ronda.hint.action == "a4"                  # tras dejar dos cartas solo queda mostrar la respuesta
    assert [h.action for h in ronda.pistas] == ["a3"] and len(ronda.options) == 2


def test_help_con_regla_fija_sube_de_a_un_escalon_y_no_baja():
    from backend.app.game.session import FUERZA
    for semilla in range(10):
        sesion = GameSession(AgenteReglaFija(), random.Random(semilla), modo="B")
        sesion.start_round()
        vistas = []
        for _ in range(6):
            vistas.append(int(sesion.help()[-1].hint.action[1]))
        fuerzas = [FUERZA[a] for a in vistas]
        assert fuerzas == sorted(fuerzas) and vistas[-1] == 4 and vistas[0] == 1
        assert len(set(vistas[:-2])) == len(vistas[:-2]) or vistas.count(4) > 1


def test_help_no_borra_la_pista_de_color_o_categoria():
    """Tras la pista de atributo, AYUDA suma una ayuda más fuerte y la pista sigue en la ronda."""
    hallados = 0
    for semilla in range(40):
        sesion = GameSession(AgenteStub(a=5, mejor=1), random.Random(semilla), modo="B")
        primera = sesion.start_round()[-1]
        if primera.hint.kind != "atributo":
            continue
        hallados += 1
        segunda = sesion.help()[-1]
        assert segunda.hint.action in ("a2", "a3", "a4")   # nunca "repetir": eso no ayuda más
        assert any(h.kind == "atributo" and h.attribute == primera.hint.attribute for h in segunda.pistas)
        tercera = sesion.help()[-1]
        assert {h.action for h in tercera.pistas} >= {"a5", segunda.hint.action}
    assert hallados >= 5


def test_tras_un_error_la_pista_sigue_en_el_turno_siguiente():
    hallados = 0
    for semilla in range(40):
        sesion = GameSession(AgenteStub(a=5, mejor=2), random.Random(semilla), modo="B")
        r = sesion.start_round()[-1]
        if r.hint.kind != "atributo":
            continue
        hallados += 1
        siguiente = sesion.submit(incorrecta(sesion), 2000)[-1]
        assert isinstance(siguiente, Round)
        activas = [siguiente.hint, *siguiente.pistas]
        assert any(h and h.kind == "atributo" for h in activas)
        assert sesion.submit(correcta(sesion), 1000)[0].ok
        despues = sesion.ultimo                       # paso nuevo: las pistas del anterior se apagan
        if isinstance(despues, Round):
            assert despues.pistas == []
    assert hallados >= 5


def test_cada_toque_de_ayuda_cuenta_en_el_resumen():
    sesion = GameSession(AgenteStub(a=0, mejor=2), random.Random(21), modo="B")
    sesion.start_round()
    sesion.help()
    sesion.help()
    sesion.submit(correcta(sesion), 1000)
    assert sesion.env.ayudas == 2


def test_30_turnos_por_tramo_sin_victoria_muestra_solucion():
    sesion = GameSession(AgenteReglaFija(), random.Random(6))
    todos = jugar(sesion, incorrecta)
    fin = todos[-1]
    assert not fin.victory
    plato = fin.summary.plato.id
    assert len(fin.summary.solucion) == len(PLATOS[plato]["pasos"])
    assert sesion.env.turno == 30
    assert fin.summary.errores >= 30


def test_tap_con_id_inexistente_se_ignora():
    sesion = GameSession(AgenteReglaFija(), random.Random(7))
    sesion.start_round()
    assert sesion.submit("no-existe", 100) == []
    assert sesion.env.turno == 0


def test_mensajes_fuera_de_lugar_dan_error():
    sesion = GameSession(AgenteReglaFija(), random.Random(8))
    sesion.start_round()
    assert isinstance(sesion.answer("SI")[0], Error)              # answer sin confirm
    msgs = sesion.submit(correcta(sesion), 1000)
    while not isinstance(msgs[-1], Confirm):
        msgs = sesion.submit(correcta(sesion), 1000)
    assert isinstance(sesion.submit("pan", 1000)[0], Error)       # tap durante confirm
    assert isinstance(sesion.help()[0], Error)                    # help durante confirm
    msgs = sesion.answer("SI")
    while not isinstance(msgs[-1], GameOver):
        msgs = sesion.submit(correcta(sesion), 1000)
    for respuesta in (sesion.submit("pan", 1), sesion.help(), sesion.answer("NO")):
        assert isinstance(respuesta[0], Error)                    # tras game_over
    assert isinstance(sesion.ultimo, GameOver)


def test_hint_a5_dice_atributo_o_repite():
    sesion = GameSession(AgenteStub(a=5), random.Random(9), modo="B")
    hint = sesion.start_round()[-1].hint
    assert hint.action == "a5"
    if hint.kind == "atributo":
        assert hint.speech.startswith("Es ") and hint.attribute is not None
    else:
        assert hint.kind == "repetir" and hint.speech


def test_sin_tabla_q_usa_regla_fija(tmp_path):
    assert isinstance(cargar_agente(tmp_path / "no_hay.npy"), AgenteReglaFija)


def test_las_imagenes_llevan_la_version_de_arasaac():
    """?v=<arasaac_id>: al cambiar un picto, el navegador no usa la imagen vieja de su caché."""
    from backend.app.game.session import picto
    from ia_models.env.catalogo import PICTOS

    assert picto("arroz").img == f"/pictos/arroz.png?v={PICTOS['arroz']['arasaac_id']}"
    ronda = GameSession(AgenteReglaFija(), random.Random(3)).start_round()[-1]
    assert all("?v=" in p.img for o in ronda.options for p in o.pictos)


def test_modo_b_solo_primero_junta_los_ingredientes_del_pedido():
    sesion = GameSession(AgenteReglaFija(), random.Random(11), modo="B")
    assert sesion.seat == "vendedor" and sesion.swap is not None
    plato = sesion.swap.order[1].id
    ronda = sesion.start_round()[-1]
    assert ronda.seat == "vendedor" and ronda.phase == 1
    assert [p.id for p in ronda.prompt] == orden_ingredientes(plato)
    todos = jugar(sesion, correcta)
    cambios = [m.phase for m in todos if isinstance(m, PhaseChange)]
    assert cambios == [2, 3] and todos[-1].victory and todos[-1].summary.plato.id == plato


def test_juntar_sigue_el_orden_que_da_la_ia():
    for semilla in range(20):
        sesion = GameSession(AgenteReglaFija(), random.Random(semilla), modo="B")
        plato = sesion.env.d
        sesion.start_round()
        for esperado in orden_ingredientes(plato):
            assert sesion.env.f == 1
            r = sesion.ronda
            buenas = [r["opciones"][i] for i in r["correctas"]]
            assert buenas == [esperado]                       # solo vale el que toca, en el orden A*
            otras = set(r["opciones"]) - {esperado}
            assert len(r["opciones"]) == 4 and not otras & set(PLATOS[plato]["ingredientes"])
            assert sesion.submit(esperado, 900)[0].ok
        assert sesion.env.f == 2 and sesion.env.k == 0


def test_no_existe_el_modo_las_dos():
    from backend.app.game.session import MODOS
    assert set(MODOS) == {"A", "B"}


def test_cooperativo_entender_con_id3_y_contadores_separados():
    from backend.app.game.cooperativo import PartidaCooperativa
    from backend.app.game.protocol import Answer, Help, Tap
    from backend.app.game.session import option_id

    partida = PartidaCooperativa(AgenteReglaFija(), random.Random(11))
    assert partida.actuar(1, Help(type="help"))[1][-1].type == "error"
    for _ in range(12):
        opciones = partida.juego.ronda
        id_ = option_id(opciones["opciones"][min(opciones["correctas"])])
        partida.actuar(0, Tap(type="tap", option_id=id_, ms=100))
        if partida.etapa == "entender":
            break
    assert partida.etapa == "entender"
    incorrecto = next(o.id for o in partida.pendiente.options if o.id != partida.plato)
    mensajes = partida.actuar(1, Tap(type="tap", option_id=incorrecto, ms=100))
    assert mensajes[1][-1].hint.action == "a5"
    assert "Lleva" in mensajes[1][-1].hint.speech
    mensajes = partida.actuar(1, Help(type="help"))
    assert mensajes[1][-1].hint.target == partida.plato
    partida.actuar(1, Tap(type="tap", option_id=partida.plato, ms=100))
    assert partida.etapa == "confirmar"
    assert partida.contadores[0].errores == 0
    assert partida.contadores[1].errores == 1
    partida.actuar(0, Answer(type="answer", value="NO"))
    assert partida.etapa == "pedir"
    assert partida.contadores[0].errores == 0
