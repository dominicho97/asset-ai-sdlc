from typing import Annotated

from fastapi import APIRouter, Request
from pydantic import BaseModel, ConfigDict, Field

from backend.app.contracts import Stage
from backend.app.services import pipeline

router = APIRouter(prefix="/api")
Index = Annotated[int, Field(strict=True, ge=0)]


class Move(BaseModel):
    model_config = ConfigDict(extra="forbid")
    stage: Stage
    insertion_index: Index
    expected_revision: Index


@router.get("/pipeline")
def board(request: Request):
    with request.app.state.engine.connect() as conn:
        return pipeline.board(conn)


@router.post("/deals/{id}/move")
def move(id: str, body: Move, request: Request):
    with request.app.state.engine.begin() as conn:
        return pipeline.move(
            conn,
            id,
            body.stage,
            body.insertion_index,
            body.expected_revision,
            actor=request.state.actor,
        )
