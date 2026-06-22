import re

from app.schemas.query import QueryFilter, QueryRequest
from app.services.parsers.base import BaseQueryParser

# ── Metric patterns (most-specific first within each metric) ─────────

METRIC_PATTERNS: dict[str, list[str]] = {
    "population_count": [
        r"מספר\s*אוכלוסייה",
        r"אוכלוסייה",
        r"population",
    ],
    "avg_monthly_salary": [
        r"שכר\s*חודשי\s*ממוצע",
        r"שכר\s*ממוצע",
        r"משכורת",
        r"שכר",
        r"salary",
    ],
    "employment_rate": [
        r"שיעור\s*תעסוקה",
        r"תעסוקה",
        r"employment",
    ],
}

# ── Group-by patterns ("לפי X" / "by X") ────────────────────────────

GROUP_BY_PATTERNS: dict[str, list[str]] = {
    "city": [r"לפי\s*(?:עיר|ערים)", r"by\s*city"],
    "gender": [r"לפי\s*(?:מגדר|מין)", r"by\s*gender"],
    "sector": [r"לפי\s*(?:ענף|מגזר)", r"by\s*sector"],
    "year": [r"לפי\s*(?:שנה|שנים)", r"by\s*year"],
    "age_group": [r"לפי\s*(?:קבוצת\s*)?גיל", r"by\s*age(?:\s*group)?"],
}

# ── Dimension value aliases → canonical Hebrew DB value ──────────────

CITY_ALIASES: dict[str, list[str]] = {
    "ירושלים": [r"ירושלים", r"jerusalem"],
    "תל אביב": [r"תל[\s\-]אביב", r"tel\s*aviv"],
    "חיפה": [r"חיפה", r"haifa"],
    "באר שבע": [r"באר[\s\-]שבע", r"beer\s*sheva", r"beersheva"],
}

GENDER_ALIASES: dict[str, list[str]] = {
    "זכר": [r"זכר", r"גברים", r"male\b", r"\bmen\b"],
    "נקבה": [r"נקבה", r"נשים", r"female\b", r"\bwomen\b"],
}

SECTOR_ALIASES: dict[str, list[str]] = {
    "הייטק": [r"הייטק", r"היי[\s\-]טק", r"טכנולוגיה", r"hi[\-\s]?tech", r"tech(?:nology)?"],
    "בריאות": [r"בריאות", r"health(?:care)?"],
    "חינוך": [r"חינוך", r"education"],
}

AGE_GROUP_PATTERN = re.compile(r"\b(\d{2}-\d{2})\b")

# ── Year patterns (range checked before single) ─────────────────────

_YEAR_RANGE_PATTERNS = [
    re.compile(r"בין\s+(\d{4})\s+ל-?(\d{4})"),
    re.compile(r"from\s+(\d{4})\s+to\s+(\d{4})", re.IGNORECASE),
    re.compile(r"(\d{4})\s*[–-]\s*(\d{4})"),
]

_SINGLE_YEAR_PATTERNS = [
    re.compile(r"(?:ב-?|בשנת\s+)(\d{4})"),
    re.compile(r"in\s+(\d{4})", re.IGNORECASE),
]

_BARE_YEAR_PATTERN = re.compile(r"\b(20\d{2})\b")


class RuleBasedQueryParser(BaseQueryParser):
    """Rule-based Hebrew/English free-text → QueryRequest parser."""

    def parse(self, text: str) -> QueryRequest:
        metric = self._extract_metric(text)
        if not metric:
            raise ValueError(
                "לא זוהה מדד בשאילתה. "
                "נא לציין מדד כגון: מספר אוכלוסייה, שכר ממוצע, שיעור תעסוקה"
            )

        group_by = self._extract_group_by(text)
        filters = self._extract_filters(text)
        year_from, year_to = self._extract_years(text)

        return QueryRequest(
            metric=metric,
            filters=filters,
            group_by=group_by,
            year_from=year_from,
            year_to=year_to,
        )

    # ── private helpers ──────────────────────────────────────────────

    def _extract_metric(self, text: str) -> str | None:
        for metric_key, patterns in METRIC_PATTERNS.items():
            for pattern in patterns:
                if re.search(pattern, text, re.IGNORECASE):
                    return metric_key
        return None

    def _extract_group_by(self, text: str) -> list[str]:
        groups: list[str] = []
        for dim_key, patterns in GROUP_BY_PATTERNS.items():
            for pattern in patterns:
                if re.search(pattern, text, re.IGNORECASE):
                    groups.append(dim_key)
                    break
        return groups

    def _extract_filters(self, text: str) -> list[QueryFilter]:
        filters: list[QueryFilter] = []

        for field, aliases in [
            ("city", CITY_ALIASES),
            ("gender", GENDER_ALIASES),
            ("sector", SECTOR_ALIASES),
        ]:
            value = self._match_aliases(text, aliases)
            if value:
                filters.append(QueryFilter(field=field, operator="eq", value=value))

        age = AGE_GROUP_PATTERN.search(text)
        if age:
            filters.append(
                QueryFilter(field="age_group", operator="eq", value=age.group(1))
            )

        return filters

    def _match_aliases(
        self, text: str, aliases: dict[str, list[str]]
    ) -> str | None:
        for canonical, patterns in aliases.items():
            for pattern in patterns:
                if re.search(pattern, text, re.IGNORECASE):
                    return canonical
        return None

    def _extract_years(self, text: str) -> tuple[int | None, int | None]:
        for pattern in _YEAR_RANGE_PATTERNS:
            match = pattern.search(text)
            if match:
                groups = [g for g in match.groups() if g]
                return int(groups[0]), int(groups[1])

        for pattern in _SINGLE_YEAR_PATTERNS:
            match = pattern.search(text)
            if match:
                year = int(match.group(1))
                return year, year

        bare = _BARE_YEAR_PATTERN.search(text)
        if bare:
            year = int(bare.group(1))
            return year, year

        return None, None