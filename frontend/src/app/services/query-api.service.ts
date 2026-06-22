import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { QueryRequest, QueryResponse, NlpQueryResponse } from '../models/query.model';

@Injectable({ providedIn: 'root' })
export class QueryApiService {
  private http = inject(HttpClient);

  execute(request: QueryRequest): Observable<QueryResponse> {
    return this.http.post<QueryResponse>('/api/queries/execute', request);
  }

  nlpQuery(text: string): Observable<NlpQueryResponse> {
    return this.http.post<NlpQueryResponse>('/api/nlp/query', { text });
  }
}