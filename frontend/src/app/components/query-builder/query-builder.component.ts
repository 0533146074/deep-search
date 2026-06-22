import { Component, inject, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { QueryApiService } from '../../services/query-api.service';
import { QueryStateService } from '../../services/query-state.service';
import { QueryRequest } from '../../models/query.model';
import {
  AGGREGATION_LABELS,
  DIMENSION_LABELS,
  METRIC_LABELS,
  OPERATOR_LABELS,
} from '../../models/label-maps';

interface Option {
  key: string;
  label: string;
}

interface FilterRow {
  field: string;
  operator: string;
  value: string;
}

function toOptions(map: Record<string, string>): Option[] {
  return Object.entries(map).map(([key, label]) => ({ key, label }));
}

@Component({
  selector: 'app-query-builder',
  imports: [
    FormsModule,
    MatFormFieldModule,
    MatSelectModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
  ],
  template: `
    <div class="card">
      <h2>בניית שאילתה</h2>

      <div class="form-row">
        <mat-form-field>
          <mat-label>מדד</mat-label>
          <mat-select [(ngModel)]="selectedMetric">
            @for (m of metrics; track m.key) {
              <mat-option [value]="m.key">{{ m.label }}</mat-option>
            }
          </mat-select>
        </mat-form-field>

        <mat-form-field>
          <mat-label>קיבוץ לפי</mat-label>
          <mat-select [(ngModel)]="selectedGroupBy" multiple>
            @for (d of dimensions; track d.key) {
              <mat-option [value]="d.key">{{ d.label }}</mat-option>
            }
          </mat-select>
        </mat-form-field>

        <mat-form-field>
          <mat-label>אגרגציה</mat-label>
          <mat-select [(ngModel)]="selectedAggregation">
            <mat-option value="">ברירת מחדל</mat-option>
            @for (a of aggregations; track a.key) {
              <mat-option [value]="a.key">{{ a.label }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
      </div>

      <div class="form-row">
        <mat-form-field>
          <mat-label>משנה</mat-label>
          <input matInput type="number" [(ngModel)]="yearFrom"
                 (ngModelChange)="yearFromSignal.set($event)">
        </mat-form-field>
        <mat-form-field>
          <mat-label>עד שנה</mat-label>
          <input matInput type="number" [(ngModel)]="yearTo"
                 (ngModelChange)="yearToSignal.set($event)">
        </mat-form-field>
      </div>
      @if (showYearHint()) {
        <p class="hint">
          <mat-icon class="hint-icon">info</mat-icon>
          טווח השנים כולל מספר שנים — ניתן להוסיף "שנה" לקיבוץ לפירוט לפי שנה
        </p>
      }

      <div class="filters-section">
        <h3>סינונים</h3>
        @for (filter of filters; track $index) {
          <div class="filter-row">
            <mat-form-field>
              <mat-label>שדה</mat-label>
              <mat-select [(ngModel)]="filter.field">
                @for (d of dimensions; track d.key) {
                  <mat-option [value]="d.key">{{ d.label }}</mat-option>
                }
              </mat-select>
            </mat-form-field>
            <mat-form-field>
              <mat-label>אופרטור</mat-label>
              <mat-select [(ngModel)]="filter.operator">
                @for (op of operators; track op.key) {
                  <mat-option [value]="op.key">{{ op.label }}</mat-option>
                }
              </mat-select>
            </mat-form-field>
            <mat-form-field>
              <mat-label>ערך</mat-label>
              <input matInput [(ngModel)]="filter.value">
            </mat-form-field>
            <button mat-icon-button color="warn" (click)="removeFilter($index)">
              <mat-icon>close</mat-icon>
            </button>
          </div>
        }
        <button mat-button (click)="addFilter()">
          <mat-icon>add</mat-icon>
          הוסף סינון
        </button>
      </div>

      <div class="actions">
        <button mat-flat-button color="primary"
                (click)="execute()"
                [disabled]="!selectedMetric || state.loading()">
          הרצת שאילתה
        </button>
      </div>
    </div>
  `,
  styles: `
    .card {
      background: white;
      border-radius: 8px;
      padding: 24px;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12);
    }
    h2 { margin: 0 0 16px; }
    h3 { margin: 16px 0 8px; }
    .form-row {
      display: flex;
      gap: 16px;
      flex-wrap: wrap;
    }
    .form-row mat-form-field { flex: 1; min-width: 160px; }
    .filter-row {
      display: flex;
      gap: 12px;
      align-items: center;
      margin-bottom: 4px;
    }
    .filter-row mat-form-field { flex: 1; }
    .actions { margin-top: 24px; }
    .hint {
      display: flex;
      align-items: center;
      gap: 6px;
      margin: 4px 0 0;
      color: #1976d2;
      font-size: 0.85em;
    }
    .hint-icon { font-size: 18px; width: 18px; height: 18px; }
  `,
})
export class QueryBuilderComponent {
  private queryApi = inject(QueryApiService);
  state = inject(QueryStateService);

  metrics = toOptions(METRIC_LABELS);
  dimensions = toOptions(DIMENSION_LABELS);
  aggregations = toOptions(AGGREGATION_LABELS);
  operators = toOptions(OPERATOR_LABELS);

  selectedMetric = '';
  selectedGroupBy: string[] = [];
  selectedAggregation = '';
  yearFrom: number | null = null;
  yearTo: number | null = null;
  filters: FilterRow[] = [];

  yearFromSignal = signal<number | null>(null);
  yearToSignal = signal<number | null>(null);

  showYearHint = computed(() => {
    const from = this.yearFromSignal();
    const to = this.yearToSignal();
    if (from == null || to == null) return false;
    return from !== to && !this.selectedGroupBy.includes('year');
  });

  addFilter() {
    this.filters = [...this.filters, { field: '', operator: 'eq', value: '' }];
  }

  removeFilter(index: number) {
    this.filters = this.filters.filter((_, i) => i !== index);
  }

  execute() {
    const request: QueryRequest = {
      metric: this.selectedMetric,
      group_by: this.selectedGroupBy,
      filters: this.filters
        .filter(f => f.field && f.value)
        .map(f => ({ field: f.field, operator: f.operator, value: f.value })),
      year_from: this.yearFrom,
      year_to: this.yearTo,
      aggregation: this.selectedAggregation || undefined,
    };

    this.state.setLastRequest(request);
    this.state.setLoading(true);
    this.queryApi.execute(request).subscribe({
      next: result => this.state.setResult(result),
      error: err => this.state.setError(err.error?.detail ?? 'שגיאה בהרצת השאילתה'),
    });
  }
}