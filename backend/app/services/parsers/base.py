from abc import ABC, abstractmethod

from app.schemas.query import QueryRequest


class BaseQueryParser(ABC):
    @abstractmethod
    def parse(self, text: str) -> QueryRequest:
        """Parse free-text into a structured QueryRequest.

        Raises ValueError with a user-facing message if the text
        cannot be parsed into a valid query.
        """