export interface SavedQueryCreate {
  name: string;
  description?: string;
  query_definition: Record<string, unknown>;
}

export interface SavedQueryOut {
  id: number;
  name: string;
  description: string | null;
  query_definition: Record<string, unknown>;
  created_at: string;
}