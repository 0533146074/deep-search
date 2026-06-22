import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { QueryResponse } from '../models/query.model';
import { SavedQueryCreate, SavedQueryOut } from '../models/saved-query.model';

@Injectable({ providedIn: 'root' })
export class SavedQueryApiService {
  private http = inject(HttpClient);

  list(): Observable<SavedQueryOut[]> {
    return this.http.get<SavedQueryOut[]>('/api/saved-queries/');
  }

  create(body: SavedQueryCreate): Observable<SavedQueryOut> {
    return this.http.post<SavedQueryOut>('/api/saved-queries/', body);
  }

  run(id: number): Observable<QueryResponse> {
    return this.http.post<QueryResponse>(`/api/saved-queries/${id}/run`, {});
  }
}