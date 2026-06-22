from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.query import QueryRequest, QueryResponse
from app.services.query_service import QueryService

router = APIRouter()


@router.post("/execute", response_model=QueryResponse)
def execute_query(request: QueryRequest, db: Session = Depends(get_db)) -> QueryResponse:
    service = QueryService(db)
    return service.execute(request)