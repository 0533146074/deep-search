import { Component, computed, inject } from '@angular/core';
import { QueryStateService } from '../../services/query-state.service';
import { METRIC_LABELS } from '../../models/label-maps';

interface Bar {
  label: string;
  value: number;
  height: number;
}

const CHART_HEIGHT = 200;

@Component({
  selector: 'app-results-chart',
  template: `
    @if (bars().length) {
      <div class="card">
        <h2>תצוגה גרפית</h2>
        <div class="chart-container">
          <svg [attr.width]="svgWidth()" [attr.height]="CHART_HEIGHT + 60"
               [attr.viewBox]="'0 0 ' + svgWidth() + ' ' + (CHART_HEIGHT + 60)">
            <!-- Y-axis baseline -->
            <line x1="0" [attr.y1]="CHART_HEIGHT" [attr.x2]="svgWidth()" [attr.y2]="CHART_HEIGHT"
                  stroke="#ccc" stroke-width="1" />

            @for (bar of bars(); track bar.label; let i = $index) {
              <!-- Bar -->
              <rect [attr.x]="i * barStep() + barPadding()"
                    [attr.y]="CHART_HEIGHT - bar.height"
                    [attr.width]="barWidth()"
                    [attr.height]="bar.height"
                    fill="#1976d2" rx="3" />

              <!-- Value label above bar -->
              <text [attr.x]="i * barStep() + barStep() / 2"
                    [attr.y]="CHART_HEIGHT - bar.height - 6"
                    text-anchor="middle" font-size="12" fill="#333">
                {{ formatValue(bar.value) }}
              </text>

              <!-- X-axis label below bar -->
              <text [attr.x]="i * barStep() + barStep() / 2"
                    [attr.y]="CHART_HEIGHT + 18"
                    text-anchor="middle" font-size="12" fill="#666">
                {{ bar.label }}
              </text>
            }
          </svg>
        </div>
      </div>
    }
  `,
  styles: `
    .card {
      background: white;
      border-radius: 8px;
      padding: 24px;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12);
    }
    h2 { margin: 0 0 16px; }
    .chart-container { overflow-x: auto; }
    svg { display: block; }
  `,
})
export class ResultsChartComponent {
  state = inject(QueryStateService);
  readonly CHART_HEIGHT = CHART_HEIGHT;

  bars = computed<Bar[]>(() => {
    const r = this.state.result();
    if (!r || r.rows.length === 0) return [];

    const dimKeys = r.rows.length > 0 ? Object.keys(r.rows[0].dimensions) : [];
    const maxVal = Math.max(...r.rows.map(row => Math.abs(row.value)), 1);

    return r.rows.map(row => {
      let label: string;
      if (dimKeys.length > 0) {
        label = dimKeys.map(k => String(row.dimensions[k] ?? '')).join(' · ');
      } else {
        label = METRIC_LABELS[r.metric] ?? r.metric;
      }
      return {
        label,
        value: row.value,
        height: Math.max((Math.abs(row.value) / maxVal) * CHART_HEIGHT * 0.85, 2),
      };
    });
  });

  barStep = computed(() => Math.max(80, 600 / Math.max(this.bars().length, 1)));
  barWidth = computed(() => this.barStep() * 0.6);
  barPadding = computed(() => this.barStep() * 0.2);
  svgWidth = computed(() => this.bars().length * this.barStep());

  formatValue(v: number): string {
    const rounded = Math.round(v * 100) / 100;
    return rounded % 1 === 0 ? rounded.toLocaleString() : rounded.toFixed(2);
  }
}