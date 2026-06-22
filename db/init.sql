BEGIN;

-- Fact table: each row is one metric observation for a dimension combination.
-- Long/narrow design — a "metric" column identifies what's measured, "value" holds
-- the number. This lets the query engine handle any metric uniformly without
-- hard-coding column names per metric.
CREATE TABLE population_records (
    id        SERIAL PRIMARY KEY,
    year      INT           NOT NULL,
    city      VARCHAR(100)  NOT NULL,
    age_group VARCHAR(50)   NOT NULL,
    gender    VARCHAR(20)   NOT NULL,
    sector    VARCHAR(100)  NOT NULL,
    metric    VARCHAR(100)  NOT NULL,
    value     NUMERIC(15,2) NOT NULL,

    UNIQUE (year, city, age_group, gender, sector, metric)
);

CREATE INDEX idx_pop_metric     ON population_records(metric);
CREATE INDEX idx_pop_year       ON population_records(year);
CREATE INDEX idx_pop_dimensions ON population_records(city, gender, sector, year);

-- Metric catalogue: drives frontend dropdowns, validates query requests,
-- and tells the query engine which aggregation to apply by default.
-- Queries may override default_aggregation on a per-request basis.
CREATE TABLE metric_metadata (
    id                  SERIAL PRIMARY KEY,
    metric_key          VARCHAR(100) UNIQUE NOT NULL,
    display_name        VARCHAR(200) NOT NULL,
    description         TEXT,
    unit                VARCHAR(50)  NOT NULL,
    default_aggregation VARCHAR(50)  NOT NULL DEFAULT 'sum'
);

-- Persisted queries: the full query definition lives in a JSONB column so
-- the frontend can reload it into the query builder without parsing.
CREATE TABLE saved_queries (
    id               SERIAL PRIMARY KEY,
    name             VARCHAR(200) NOT NULL,
    description      TEXT,
    query_definition JSONB        NOT NULL,
    created_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ============================================================
-- Seed data
-- ============================================================

INSERT INTO metric_metadata (metric_key, display_name, description, unit, default_aggregation) VALUES
    ('population_count',   'מספר אוכלוסייה',   'מספר הפרטים בקבוצה הדמוגרפית',             'איש',  'sum'),
    ('avg_monthly_salary', 'שכר חודשי ממוצע',   'שכר חודשי ברוטו ממוצע בשקלים חדשים',      '₪',     'avg'),
    ('employment_rate',    'שיעור תעסוקה',      'אחוז האוכלוסייה בגיל העבודה המועסקת',      '%',     'avg');

INSERT INTO population_records (year, city, age_group, gender, sector, metric, value) VALUES
    -- ── מספר אוכלוסייה ───────────────────────────────────────
    (2022, 'ירושלים',   '25-34', 'זכר',  'הייטק',    'population_count',  12500),
    (2022, 'ירושלים',   '25-34', 'נקבה',  'הייטק',    'population_count',   8200),
    (2022, 'תל אביב',   '25-34', 'זכר',  'הייטק',    'population_count',  28400),
    (2022, 'תל אביב',   '25-34', 'נקבה',  'הייטק',    'population_count',  19600),
    (2022, 'חיפה',      '35-44', 'זכר',  'בריאות',   'population_count',   6800),
    (2022, 'חיפה',      '35-44', 'נקבה',  'בריאות',   'population_count',  11200),
    (2022, 'באר שבע',   '18-24', 'זכר',  'חינוך',    'population_count',   3800),
    (2022, 'באר שבע',   '18-24', 'נקבה',  'חינוך',    'population_count',   4600),
    (2023, 'ירושלים',   '25-34', 'זכר',  'הייטק',    'population_count',  13100),
    (2023, 'ירושלים',   '25-34', 'נקבה',  'הייטק',    'population_count',   9000),
    (2023, 'תל אביב',   '25-34', 'זכר',  'הייטק',    'population_count',  30200),
    (2023, 'תל אביב',   '25-34', 'נקבה',  'הייטק',    'population_count',  21400),
    (2023, 'חיפה',      '35-44', 'נקבה',  'בריאות',   'population_count',  11800),
    (2023, 'באר שבע',   '18-24', 'זכר',  'חינוך',    'population_count',   4200),
    (2023, 'באר שבע',   '18-24', 'נקבה',  'חינוך',    'population_count',   5100),

    -- ── שכר חודשי ממוצע (₪) ──────────────────────────────────
    (2022, 'תל אביב',   '25-34', 'זכר',  'הייטק',    'avg_monthly_salary', 28500),
    (2022, 'תל אביב',   '25-34', 'נקבה',  'הייטק',    'avg_monthly_salary', 24800),
    (2022, 'ירושלים',   '25-34', 'זכר',  'הייטק',    'avg_monthly_salary', 22000),
    (2022, 'ירושלים',   '25-34', 'נקבה',  'הייטק',    'avg_monthly_salary', 19500),
    (2022, 'חיפה',      '35-44', 'זכר',  'בריאות',   'avg_monthly_salary', 18200),
    (2022, 'חיפה',      '35-44', 'נקבה',  'בריאות',   'avg_monthly_salary', 16800),
    (2023, 'תל אביב',   '25-34', 'זכר',  'הייטק',    'avg_monthly_salary', 30100),
    (2023, 'תל אביב',   '25-34', 'נקבה',  'הייטק',    'avg_monthly_salary', 26500),
    (2023, 'באר שבע',   '18-24', 'זכר',  'חינוך',    'avg_monthly_salary',  8900),
    (2023, 'באר שבע',   '18-24', 'נקבה',  'חינוך',    'avg_monthly_salary',  8400),

    -- ── שיעור תעסוקה (%) ─────────────────────────────────────
    (2022, 'תל אביב',   '25-34', 'זכר',  'הייטק',    'employment_rate', 94.2),
    (2022, 'תל אביב',   '25-34', 'נקבה',  'הייטק',    'employment_rate', 89.5),
    (2022, 'ירושלים',   '25-34', 'זכר',  'הייטק',    'employment_rate', 88.1),
    (2022, 'חיפה',      '35-44', 'נקבה',  'בריאות',   'employment_rate', 91.7),
    (2023, 'תל אביב',   '25-34', 'זכר',  'הייטק',    'employment_rate', 93.8),
    (2023, 'באר שבע',   '18-24', 'נקבה',  'חינוך',    'employment_rate', 62.3);

COMMIT;
