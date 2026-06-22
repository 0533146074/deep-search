import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { QueryApiService } from '../../services/query-api.service';
import { QueryStateService } from '../../services/query-state.service';
import { QueryRequest } from '../../models/query.model';
import { METRIC_LABELS, DIMENSION_LABELS } from '../../models/label-maps';

@Component({
  selector: 'app-free-text-search',
  imports: [FormsModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule],
  template: `
    <div class="card">
      <h2>חיפוש חופשי</h2>
      <div class="search-row">
        <mat-form-field class="search-input">
          <mat-label>הקלד שאילתה בטקסט חופשי</mat-label>
          <input matInput [(ngModel)]="searchText"
                 placeholder="למשל: שכר ממוצע לפי עיר ב-2023"
                 (keydown.enter)="search()">
        </mat-form-field>
        <button mat-flat-button color="primary"
                (click)="search()"
                [disabled]="!searchText.trim() || loading()">
          <mat-icon>search</mat-icon>
          חיפוש
        </button>
      </div>
      @if (interpretation()) {
        <p class="interpretation">
          <mat-icon class="interpretation-icon">check_circle</mat-icon>
          הבנתי: {{ interpretation() }}
        </p>
      }
      @if (error()) {
        <p class="error">
          <mat-icon class="error-icon">error</mat-icon>
          {{ error() }}
        </p>
      }
    </div>
  `,
  styles: `
    .card {
      background: white;
      border-radius: 8px;
      padding: 24px;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12);
    }
    h2 { margin: 0 0 12px; }
    .search-row {
      display: flex;
      gap: 12px;
      align-items: center;
    }
    .search-input { flex: 1; }
    .interpretation {
      display: flex;
      align-items: center;
      gap: 6px;
      margin: 8px 0 0;
      color: #2e7d32;
      font-size: 0.9em;
    }
    .interpretation-icon { font-size: 18px; width: 18px; height: 18px; }
    .error {
      display: flex;
      align-items: center;
      gap: 6px;
      margin: 8px 0 0;
      color: #d32f2f;
      font-size: 0.9em;
    }
    .error-icon { font-size: 18px; width: 18px; height: 18px; }
  `,
})
export class FreeTextSearchComponent {
  private queryApi = inject(QueryApiService);
  private state = inject(QueryStateService);

  searchText = '';
  loading = signal(false);
  interpretation = signal('');
  error = signal('');

  search() {
    const text = this.searchText.trim();
    if (!text) return;

    this.loading.set(true);
    this.interpretation.set('');
    this.error.set('');

    this.queryApi.nlpQuery(text).subscribe({
      next: response => {
        this.interpretation.set(this.summarize(response.interpreted_query));
        this.state.setLastRequest(response.interpreted_query);
        this.state.setResult(response.result);
        this.loading.set(false);
      },
      error: err => {
        this.error.set(err.error?.detail ?? 'שגיאה בעיבוד השאילתה');
        this.loading.set(false);
      },
    });
  }

  private summarize(q: QueryRequest): string {
    const parts: string[] = [];

    parts.push(METRIC_LABELS[q.metric] ?? q.metric);

    for (const f of q.filters) {
      const dim = DIMENSION_LABELS[f.field] ?? f.field;
      parts.push(`${dim}: ${f.value}`);
    }

    if (q.group_by.length) {
      const labels = q.group_by.map(g => DIMENSION_LABELS[g] ?? g).join(', ');
      parts.push(`לפי ${labels}`);
    }

    if (q.year_from && q.year_to && q.year_from !== q.year_to) {
      parts.push(`${q.year_from}–${q.year_to}`);
    } else if (q.year_from) {
      parts.push(`${q.year_from}`);
    }

    return parts.join(', ');
  }
}