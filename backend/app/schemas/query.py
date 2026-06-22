from pydantic import BaseModel


class QueryFilter(BaseModel):
    field: str
    operator: str = "eq"
    value: str | list[str]


class QueryRequest(BaseModel):
    metric: str
    filters: list[QueryFilter] = []
    group_by: list[str] = []
    year_from: int | None = None
    year_to: int | None = None
    aggregation: str | None = None


class QueryResultRow(BaseModel):
    dimensions: dict[str, str]
    value: float


class QueryResponse(BaseModel):
    metric: str
    aggregation: str
    rows: list[QueryResultRow]
    total_rows: int