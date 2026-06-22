export interface QueryFilter {
  field: string;
  operator: string;
  value: string | string[];
}

export interface QueryRequest {
  metric: string;
  filters: QueryFilter[];
  group_by: string[];
  year_from?: number | null;
  year_to?: number | null;
  aggregation?: string | null;
}

export interface QueryResultRow {
  dimensions: Record<string, string>;
  value: number;
}

export interface QueryResponse {
  metric: string;
  aggregation: string;
  rows: QueryResultRow[];
  total_rows: number;
}

export interface NlpQueryResponse {
  interpreted_query: QueryRequest;
  result: QueryResponse;
}