"""Catálogo y creación de salas cooperativas."""

from fastapi import APIRouter, HTTPException, Request

from backend.app.game.protocol import CodigoSala
from backend.app.game.rooms import PICTOS_SALA, SalaOcupada
from backend.app.game.session import picto
from ia_models.env.catalogo import PICTOS

router = APIRouter(prefix="/api")


@router.get("/catalogo")
async def catalogo():
    return {"pictos": [picto(id_) for id_ in PICTOS], "codigo_sala": [picto(id_) for id_ in PICTOS_SALA]}


@router.post("/salas", status_code=201)
async def crear_sala(request: Request) -> CodigoSala:
    try:
        return request.app.state.rooms.crear_cooperativa()
    except SalaOcupada as exc:
        raise HTTPException(status_code=503, detail="Ahora no quedan salas disponibles") from exc
