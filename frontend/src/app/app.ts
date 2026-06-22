import { Component } from '@angular/core';
import { BidiModule } from '@angular/cdk/bidi';
import { QueryBuilderComponent } from './components/query-builder/query-builder.component';
import { ResultsTableComponent } from './components/results-table/results-table.component';
import { ResultsChartComponent } from './components/results-chart/results-chart.component';
import { SavedQueriesListComponent } from './components/saved-queries-list/saved-queries-list.component';
import { FreeTextSearchComponent } from './components/free-text-search/free-text-search.component';

@Component({
  selector: 'app-root',
  imports: [
    BidiModule,
    QueryBuilderComponent,
    ResultsTableComponent,
    ResultsChartComponent,
    SavedQueriesListComponent,
    FreeTextSearchComponent,
  ],
  template: `
    <div class="app-container" dir="rtl">
      <h1>Deep Search — חיפוש מתקדם</h1>
      <div class="main-layout">
        <div class="query-panel">
          <app-query-builder />
          <app-free-text-search />
        </div>
        <aside class="saved-panel">
          <app-saved-queries-list />
        </aside>
      </div>
      <app-results-table />
      <app-results-chart />
    </div>
  `,
  styles: `
    .app-container {
      max-width: 1200px;
      margin: 0 auto;
      padding: 24px;
    }
    h1 { margin: 0 0 24px; }
    .main-layout {
      display: grid;
      grid-template-columns: 2fr 1fr;
      gap: 24px;
      margin-bottom: 24px;
    }
    .query-panel {
      display: flex;
      flex-direction: column;
      gap: 24px;
    }
  `,
})
export class App {}