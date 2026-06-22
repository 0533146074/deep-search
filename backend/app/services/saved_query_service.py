from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models.saved_query import SavedQuery
from app.repositories.saved_query_repository import SavedQueryRepository
from app.schemas.query import QueryRequest, QueryResponse
from app.schemas.saved_query import SavedQueryCreate
from app.services.query_service import QueryService


class SavedQueryService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.repo = SavedQueryRepository(db)

    def list_all(self) -> list[SavedQuery]:
        return self.repo.get_all()

    def create(self, data: SavedQueryCreate) -> SavedQuery:
        return self.repo.create(data)

    def run_by_id(self, query_id: int) -> QueryResponse:
        saved = self.repo.get_by_id(query_id)
        if not saved:
            raise HTTPException(status_code=404, detail=f"Saved query {query_id} not found")
        request = QueryRequest(**saved.query_definition)
        query_service = QueryService(self.db)
        return query_service.execute(request)