from pydantic import BaseModel

from app.schemas.query import QueryRequest, QueryResponse


class NlpQueryRequest(BaseModel):
    text: str


class NlpQueryResponse(BaseModel):
    interpreted_query: QueryRequest
    result: QueryResponse