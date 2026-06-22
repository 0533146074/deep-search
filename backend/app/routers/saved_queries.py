from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.query import QueryResponse
from app.schemas.saved_query import SavedQueryCreate, SavedQueryOut
from app.services.saved_query_service import SavedQueryService

router = APIRouter()


@router.get("/", response_model=list[SavedQueryOut])
def list_saved_queries(db: Session = Depends(get_db)) -> list[SavedQueryOut]:
    service = SavedQueryService(db)
    return service.list_all()


@router.post("/", response_model=SavedQueryOut, status_code=201)
def create_saved_query(body: SavedQueryCreate, db: Session = Depends(get_db)) -> SavedQueryOut:
    service = SavedQueryService(db)
    return service.create(body)


@router.post("/{query_id}/run", response_model=QueryResponse)
def run_saved_query(query_id: int, db: Session = Depends(get_db)) -> QueryResponse:
    service = SavedQueryService(db)
    return service.run_by_id(query_id)