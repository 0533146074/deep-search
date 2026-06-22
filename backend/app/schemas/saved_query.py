from datetime import datetime

from pydantic import BaseModel


class SavedQueryCreate(BaseModel):
    name: str
    description: str | None = None
    query_definition: dict


class SavedQueryOut(BaseModel):
    id: int
    name: str
    description: str | None
    query_definition: dict
    created_at: datetime

    model_config = {"from_attributes": True}