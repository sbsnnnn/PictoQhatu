import json

import pytest
from fastapi.testclient import TestClient
from starlette.websockets import WebSocketDisconnect

from backend.app.game.protocol import CIERRE_REEMPLAZADA, CIERRE_SALA_OCUPADA
from backend.app.game.session import option_id
from backend.app.main import create_app

JOIN = {"type": "join", "alias": "Ana", "avatar": "manzana"}
ESPERA = {"round", "confirm", "game_over"}     # mensajes tras los que el servidor espera al jugador


@pytest.fixture
def app():
    return create_app()


def hasta_espera(ws):
    """Lee mensajes hasta uno que pide una intención del jugador."""
    msgs = [ws.receive_json()]
    while msgs[-1]["type"] not in ESPERA:
        msgs.append(ws.receive_json())
    return msgs


def correcta(app, sala):
    r = app.state.rooms.salas[sala].sesion.ronda
    return option_id(r["opciones"][min(r["correctas"])])


def test_partida_completa_por_ws(app):
    with TestClient(app) as client, client.websocket_connect("/ws/sala1") as ws:
        ws.send_json(JOIN)
        joined = ws.receive_json()
        assert joined["type"] == "joined" and joined["seat"] == "cliente" and joined["seat_token"]
        msgs = hasta_espera(ws)
        tipos = []
        while msgs[-1]["type"] != "game_over":
            assert len(tipos) < 500
            if msgs[-1]["type"] == "confirm":
                ws.send_json({"type": "answer", "value": "SI"})
            else:
                ws.send_json({"type": "tap", "option_id": correcta(app, "sala1"), "ms": 2000})
            msgs = hasta_espera(ws)
            tipos += [m["type"] for m in msgs]
        assert "role_swap" in tipos and "phase_change" in tipos
        assert msgs[-1]["victory"] is True


def test_reconexion_con_seat_token_reenvia_la_ronda(app):
    with TestClient(app) as client:
        with client.websocket_connect("/ws/sala2") as ws:
            ws.send_json(JOIN)
            token = ws.receive_json()["seat_token"]
            ronda = ws.receive_json()
        with client.websocket_connect("/ws/sala2") as ws:
            ws.send_json({**JOIN, "seat_token": token})
            joined = ws.receive_json()
            assert joined == {"type": "joined", "seat": "cliente", "seat_token": token}
            assert ws.receive_json() == ronda


def test_json_invalido_da_error_y_sigue(app):
    with TestClient(app) as client, client.websocket_connect("/ws/sala3") as ws:
        ws.send_text("{no es json")
        assert ws.receive_json()["type"] == "error"
        ws.send_text(json.dumps({"type": "tap", "option_id": "pan", "ms": 1}))   # antes de join
        assert ws.receive_json()["type"] == "error"
        ws.send_json(JOIN)
        assert ws.receive_json()["type"] == "joined"


def test_segundo_humano_sin_token_recibe_error(app):
    with TestClient(app) as client:
        with client.websocket_connect("/ws/sala4") as ws:
            ws.send_json(JOIN)
            ws.receive_json()
        with client.websocket_connect("/ws/sala4") as ws:
            ws.send_json(JOIN)
            assert ws.receive_json()["type"] == "error"
            with pytest.raises(WebSocketDisconnect) as cierre:
                ws.receive_json()
            assert cierre.value.code == CIERRE_SALA_OCUPADA


def test_la_ultima_conexion_con_el_token_reemplaza_a_la_anterior(app):
    with TestClient(app) as client, client.websocket_connect("/ws/sala5") as vieja:
        vieja.send_json(JOIN)
        token = vieja.receive_json()["seat_token"]
        ronda = vieja.receive_json()
        with client.websocket_connect("/ws/sala5") as nueva:
            nueva.send_json({**JOIN, "seat_token": token})
            assert nueva.receive_json()["type"] == "joined"
            assert nueva.receive_json() == ronda
            with pytest.raises(WebSocketDisconnect) as cierre:
                vieja.receive_json()
            assert cierre.value.code == CIERRE_REEMPLAZADA
            nueva.send_json({"type": "tap", "option_id": correcta(app, "sala5"), "ms": 1})
            assert nueva.receive_json()["type"] == "feedback"


def test_reconexion_en_el_modo_b_reenvia_el_pedido(app):
    with TestClient(app) as client:
        with client.websocket_connect("/ws/sala6") as ws:
            ws.send_json(JOIN)
            token = ws.receive_json()["seat_token"]
            msgs = hasta_espera(ws)
            while msgs[-1]["type"] != "confirm":
                ws.send_json({"type": "tap", "option_id": correcta(app, "sala6"), "ms": 2000})
                msgs = hasta_espera(ws)
            ws.send_json({"type": "answer", "value": "SI"})
            msgs = hasta_espera(ws)
            swap, ronda = msgs[0], msgs[-1]
            assert swap["type"] == "role_swap" and ronda["seat"] == "vendedor"
        with client.websocket_connect("/ws/sala6") as ws:
            ws.send_json({**JOIN, "seat_token": token})
            assert ws.receive_json()["type"] == "joined"
            assert ws.receive_json() == swap        # sin esto, tras recargar no se ve qué pidió la IA
            assert ws.receive_json() == ronda


def _sala_coop(client):
    resp = client.post("/api/salas")
    assert resp.status_code == 201
    datos = resp.json()
    assert len(datos["codigo"]) == 3
    return f"/ws/{datos['sala']}"


def _unirse_coop(ws, token=None):
    ws.send_json({**JOIN, "modo": "C", "seat_token": token})
    m = ws.receive_json()
    assert m["type"] == "joined"
    return m


def _hasta(ws, *tipos):
    for _ in range(25):
        m = ws.receive_json()
        if m["type"] in tipos:
            return m
    pytest.fail(f"No llego ninguno de {tipos}")


def test_cooperativo_dos_pedidos_y_rotacion(app):
    with TestClient(app) as client:
        url = _sala_coop(client)
        with client.websocket_connect(url) as a, client.websocket_connect(url) as b:
            assert _unirse_coop(a)["seat"] == "cliente"
            assert _hasta(a, "lobby")["presentes"] == 1
            assert _unirse_coop(b)["seat"] == "vendedor"
            sockets = (a, b)
            partida = app.state.rooms.cooperativas[url.split("/")[-1]].partida
            for n in range(2):
                assert partida.cliente == n
                for _ in range(40):
                    activo = partida.activo
                    ws = sockets[activo]
                    m = _hasta(ws, "round", "confirm")
                    if m["type"] == "confirm":
                        ws.send_json({"type": "answer", "value": "SI"})
                        assert _hasta(ws, "vista")["etapa"] == "cocinar"
                    else:
                        ws.send_json(partida.intencion_ia().model_dump())
                        assert _hasta(ws, "feedback")["ok"]
                        assert _hasta(sockets[1 - activo], "partner")["ok"]
                    if partida.numero != n + 1 or partida.terminado:
                        break
                if n == 0:
                    assert _hasta(a, "role_swap")["seat"] == "vendedor"
                    assert _hasta(b, "role_swap")["seat"] == "cliente"
            finales = [_hasta(ws, "game_over") for ws in sockets]
            assert finales[0] == finales[1]
            assert finales[0]["victory"]
            assert all(c["turnos"] > 0 for c in finales[0]["jugadores"].values())


def test_cooperativo_rechaza_tercero_y_reconecta(app):
    with TestClient(app) as client:
        url = _sala_coop(client)
        with client.websocket_connect(url) as a:
            token = _unirse_coop(a)["seat_token"]
            _hasta(a, "lobby")
            with client.websocket_connect(url) as b:
                _unirse_coop(b)
                ronda = _hasta(a, "round")
                with client.websocket_connect(url) as c:
                    c.send_json({**JOIN, "modo": "C"})
                    assert c.receive_json()["type"] == "error"
                    with pytest.raises(WebSocketDisconnect) as cierre:
                        c.receive_json()
                    assert cierre.value.code == CIERRE_SALA_OCUPADA
                with client.websocket_connect(url) as nuevo:
                    assert _unirse_coop(nuevo, token)["seat"] == "cliente"
                    assert _hasta(nuevo, "round") == ronda


def test_cooperativo_reemplaza_un_asiento_ausente_con_ia(app):
    with TestClient(app) as client:
        url = _sala_coop(client)
        with client.websocket_connect(url) as b:
            with client.websocket_connect(url) as a:
                _unirse_coop(a)
                _hasta(a, "lobby")
                _unirse_coop(b)
                _hasta(a, "round")
                app.state.rooms.espera_ausencia = 0.01
            assert _hasta(b, "partner")["ok"]
            assert _hasta(b, "round")["etapa"] == "entender"
            partida = app.state.rooms.cooperativas[url.split("/")[-1]].partida
            assert partida.contadores[0].turnos == 0
