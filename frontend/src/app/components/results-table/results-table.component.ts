import { Component, computed, inject } from '@angular/core';
import { MatTableModule } from '@angular/material/table';
import { QueryStateService } from '../../services/query-state.service';
import { AGGREGATION_LABELS, DIMENSION_LABELS } from '../../models/label-maps';

@Component({
  selector: 'app-results-table',
  imports: [MatTableModule],
  template: `
    @if (state.loading()) {
      <p class="status">טוען...</p>
    }
    @if (state.error(); as err) {
      <p class="status error">{{ err }}</p>
    }
    @if (state.result(); as r) {
      <div class="card">
        <h2>תוצאות ({{ r.total_rows }} שורות, {{ aggLabel(r.aggregation) }}) — {{ yearRangeLabel() }}{{ filtersLabel() }}</h2>
        <table mat-table [dataSource]="tableData()">
          @for (col of displayColumns(); track col) {
            <ng-container [matColumnDef]="col">
              <th mat-header-cell *matHeaderCellDef>{{ columnLabel(col) }}</th>
              <td mat-cell *matCellDef="let row">{{ row[col] }}</td>
            </ng-container>
          }
          <tr mat-header-row *matHeaderRowDef="displayColumns()"></tr>
          <tr mat-row *matRowDef="let row; columns: displayColumns()"></tr>
        </table>
      </div>
    }
  `,
  styles: `
    .card {
      background: white;
      border-radius: 8px;
      padding: 24px;
      margin-bottom: 24px;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12);
      overflow-x: auto;
    }
    h2 { margin: 0 0 16px; }
    table { width: 100%; }
    .status { padding: 16px; text-align: center; color: #666; }
    .error { color: #d32f2f; }
  `,
})
export class ResultsTableComponent {
  state = inject(QueryStateService);

  filtersLabel = computed(() => {
    const req = this.state.lastRequest();
    if (!req || req.filters.length === 0) return '';
    const parts = req.filters.map(f => {
      const dim = DIMENSION_LABELS[f.field] ?? f.field;
      return `${dim}: ${f.value}`;
    });
    return ` | ${parts.join(', ')}`;
  });

  yearRangeLabel = computed(() => {
    const req = this.state.lastRequest();
    if (!req) return 'כל השנים';
    const { year_from, year_to } = req;
    if (year_from && year_to) return `${year_from}–${year_to}`;
    if (year_from) return `${year_from}+`;
    if (year_to) return `עד ${year_to}`;
    return 'כל השנים';
  });

  displayColumns = computed(() => {
    const r = this.state.result();
    if (!r || r.rows.length === 0) return [];
    const dims = Object.keys(r.rows[0].dimensions);
    return [...dims, 'value'];
  });

  tableData = computed(() => {
    const r = this.state.result();
    if (!r) return [];
    return r.rows.map(row => ({
      ...row.dimensions,
      value: Math.round(row.value * 100) / 100,
    }));
  });

  columnLabel(col: string): string {
    if (col === 'value') return 'ערך';
    return DIMENSION_LABELS[col] ?? col;
  }

  aggLabel(key: string): string {
    return AGGREGATION_LABELS[key] ?? key;
  }
}