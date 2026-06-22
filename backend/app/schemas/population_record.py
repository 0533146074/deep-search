from pydantic import BaseModel


class PopulationRecordOut(BaseModel):
    id: int
    year: int
    city: str
    age_group: str
    gender: str
    sector: str
    metric: str
    value: float

    model_config = {"from_attributes": True}