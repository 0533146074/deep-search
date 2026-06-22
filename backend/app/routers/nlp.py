from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.nlp import NlpQueryRequest, NlpQueryResponse
from app.services.nlp_service import NlpService

router = APIRouter()


@router.post("/query", response_model=NlpQueryResponse)
def nlp_query(body: NlpQueryRequest, db: Session = Depends(get_db)) -> NlpQueryResponse:
    service = NlpService(db)
    return service.execute(body.text)