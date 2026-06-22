from sqlalchemy.orm import DeclarativeBase


class Base(DeclarativeBase):
    pass


from app.models.population_record import PopulationRecord  # noqa: E402, F401
from app.models.saved_query import SavedQuery  # noqa: E402, F401
from app.models.metric_metadata import MetricMetadata  # noqa: E402, F401
