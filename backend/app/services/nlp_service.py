from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.schemas.nlp import NlpQueryResponse
from app.services.parsers.base import BaseQueryParser
from app.services.parsers.rule_based import RuleBasedQueryParser
from app.services.query_service import QueryService


class NlpService:
    def __init__(self, db: Session, parser: BaseQueryParser | None = None) -> None:
        self.db = db
        self.parser = parser or RuleBasedQueryParser()

    def execute(self, text: str) -> NlpQueryResponse:
        try:
            query_request = self.parser.parse(text)
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))

        query_service = QueryService(self.db)
        result = query_service.execute(query_request)

        return NlpQueryResponse(
            interpreted_query=query_request,
            result=result,
        )