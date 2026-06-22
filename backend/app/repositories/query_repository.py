from sqlalchemy import func as sql_func
from sqlalchemy.orm import Session

from app.models.population_record import PopulationRecord

DIMENSION_COLUMNS = {"year", "city", "age_group", "gender", "sector"}

AGGREGATION_FUNCS = {
    "sum": sql_func.sum,
    "avg": sql_func.avg,
    "count": sql_func.count,
    "min": sql_func.min,
    "max": sql_func.max,
}

FILTER_OPERATORS = {
    "eq": lambda col, val: col == val,
    "ne": lambda col, val: col != val,
    "gt": lambda col, val: col > val,
    "lt": lambda col, val: col < val,
    "gte": lambda col, val: col >= val,
    "lte": lambda col, val: col <= val,
    "in": lambda col, val: col.in_(val if isinstance(val, list) else [val]),
}


class QueryRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def run(
        self,
        metric: str,
        agg_key: str,
        group_by: list[str],
        filters: list[dict],
        year_from: int | None,
        year_to: int | None,
    ) -> list[tuple]:
        group_cols = [getattr(PopulationRecord, col) for col in group_by]
        agg_fn = AGGREGATION_FUNCS[agg_key]
        agg_expr = agg_fn(PopulationRecord.value).label("agg_value")

        query = self.db.query(*group_cols, agg_expr).filter(
            PopulationRecord.metric == metric
        )

        if year_from is not None:
            query = query.filter(PopulationRecord.year >= year_from)
        if year_to is not None:
            query = query.filter(PopulationRecord.year <= year_to)

        for f in filters:
            col = getattr(PopulationRecord, f["field"])
            op = FILTER_OPERATORS[f["operator"]]
            query = query.filter(op(col, f["value"]))

        if group_cols:
            query = query.group_by(*group_cols)

        return query.all()