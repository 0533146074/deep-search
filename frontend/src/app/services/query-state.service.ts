import { Injectable, signal } from '@angular/core';
import { QueryRequest, QueryResponse } from '../models/query.model';

@Injectable({ providedIn: 'root' })
export class QueryStateService {
  readonly result = signal<QueryResponse | null>(null);
  readonly lastRequest = signal<QueryRequest | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  setResult(response: QueryResponse) {
    this.result.set(response);
    this.error.set(null);
    this.loading.set(false);
  }

  setLastRequest(request: QueryRequest) {
    this.lastRequest.set(request);
  }

  setLoading(value: boolean) {
    this.loading.set(value);
  }

  setError(message: string) {
    this.error.set(message);
    this.result.set(null);
    this.loading.set(false);
  }
}