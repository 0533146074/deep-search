from sqlalchemy.orm import Session

from app.models.saved_query import SavedQuery
from app.schemas.saved_query import SavedQueryCreate


class SavedQueryRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get_all(self) -> list[SavedQuery]:
        return self.db.query(SavedQuery).order_by(SavedQuery.created_at.desc()).all()

    def get_by_id(self, query_id: int) -> SavedQuery | None:
        return self.db.query(SavedQuery).filter(SavedQuery.id == query_id).first()

    def create(self, data: SavedQueryCreate) -> SavedQuery:
        record = SavedQuery(**data.model_dump())
        self.db.add(record)
        self.db.commit()
        self.db.refresh(record)
        return record