import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { SavedQueryApiService } from '../../services/saved-query-api.service';
import { QueryStateService } from '../../services/query-state.service';
import { SavedQueryOut } from '../../models/saved-query.model';

@Component({
  selector: 'app-saved-queries-list',
  imports: [FormsModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule],
  template: `
    <div class="card">
      <h2>שאילתות שמורות</h2>

      @if (state.lastRequest()) {
        <div class="save-section">
          <mat-form-field>
            <mat-label>שם השאילתה</mat-label>
            <input matInput [(ngModel)]="newQueryName">
          </mat-form-field>
          <button mat-flat-button (click)="save()" [disabled]="!newQueryName">
            <mat-icon>save</mat-icon>
            שמור
          </button>
        </div>
      }

      <div class="list">
        @for (sq of savedQueries; track sq.id) {
          <div class="item">
            <span class="name">{{ sq.name }}</span>
            <button mat-icon-button (click)="run(sq.id)" title="הרץ שאילתה">
              <mat-icon>play_arrow</mat-icon>
            </button>
          </div>
        } @empty {
          <p class="empty">אין שאילתות שמורות</p>
        }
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
    .save-section {
      display: flex;
      gap: 8px;
      align-items: center;
      margin-bottom: 16px;
    }
    .save-section mat-form-field { flex: 1; }
    .item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 8px 0;
      border-bottom: 1px solid #eee;
    }
    .item:last-child { border-bottom: none; }
    .name { font-weight: 500; }
    .empty { color: #999; text-align: center; }
  `,
})
export class SavedQueriesListComponent implements OnInit {
  private savedQueryApi = inject(SavedQueryApiService);
  state = inject(QueryStateService);

  savedQueries: SavedQueryOut[] = [];
  newQueryName = '';

  ngOnInit() {
    this.loadQueries();
  }

  loadQueries() {
    this.savedQueryApi.list().subscribe(queries => (this.savedQueries = queries));
  }

  save() {
    const request = this.state.lastRequest();
    if (!request) return;
    this.savedQueryApi
      .create({ name: this.newQueryName, query_definition: { ...request } })
      .subscribe(() => {
        this.newQueryName = '';
        this.loadQueries();
      });
  }

  run(id: number) {
    this.state.setLoading(true);
    this.savedQueryApi.run(id).subscribe({
      next: result => this.state.setResult(result),
      error: err => this.state.setError(err.error?.detail ?? 'שגיאה'),
    });
  }
}