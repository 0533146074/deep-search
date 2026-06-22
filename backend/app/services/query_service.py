from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models.metric_metadata import MetricMetadata
from app.repositories.query_repository import (
    AGGREGATION_FUNCS,
    DIMENSION_COLUMNS,
    FILTER_OPERATORS,
    QueryRepository,
)
from app.schemas.query import QueryRequest, QueryResponse, QueryResultRow


class QueryService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.repo = QueryRepository(db)

    def execute(self, request: QueryRequest) -> QueryResponse:
        metadata = self._get_metric_metadata(request.metric)
        agg_key = request.aggregation or metadata.default_aggregation
        self._validate(request, agg_key)

        rows = self.repo.run(
            metric=request.metric,
            agg_key=agg_key,
            group_by=request.group_by,
            filters=[f.model_dump() for f in request.filters],
            year_from=request.year_from,
            year_to=request.year_to,
        )

        result_rows = []
        for row in rows:
            dims = {col: str(row[i]) for i, col in enumerate(request.group_by)}
            value = float(row[-1])
            result_rows.append(QueryResultRow(dimensions=dims, value=value))

        return QueryResponse(
            metric=request.metric,
            aggregation=agg_key,
            rows=result_rows,
            total_rows=len(result_rows),
        )

    def _get_metric_metadata(self, metric_key: str) -> MetricMetadata:
        metadata = (
            self.db.query(MetricMetadata)
            .filter(MetricMetadata.metric_key == metric_key)
            .first()
        )
        if not metadata:
            raise HTTPException(status_code=400, detail=f"Unknown metric: {metric_key}")
        return metadata

    def _validate(self, request: QueryRequest, agg_key: str) -> None:
        invalid_groups = set(request.group_by) - DIMENSION_COLUMNS
        if invalid_groups:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid group_by fields: {invalid_groups}",
            )

        for f in request.filters:
            if f.field not in DIMENSION_COLUMNS:
                raise HTTPException(
                    status_code=400,
                    detail=f"Invalid filter field: {f.field}",
                )
            if f.operator not in FILTER_OPERATORS:
                raise HTTPException(
                    status_code=400,
                    detail=f"Invalid filter operator: {f.operator}",
                )

        if agg_key not in AGGREGATION_FUNCS:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid aggregation: {agg_key}",
            )