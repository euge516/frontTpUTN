import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export interface HBarDatum { label: string; value: number; }

/** Barras horizontales con el valor al lado: ideal para rankings (top productos) y reparto por método de pago. */
@Component({
  selector: 'app-hbar-chart',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
  <ul class="space-y-2" [attr.aria-label]="ariaLabel()">
    @for (r of rows(); track r.label) {
      <li>
        <div class="flex justify-between gap-2 text-sm">
          <span class="truncate" [title]="r.label">{{ r.label }}</span>
          <span class="font-semibold tabular-nums">{{ format()(r.value) }}</span>
        </div>
        <div class="mt-0.5 h-2 rounded bg-gray-100" aria-hidden="true">
          <div class="h-2 rounded bg-indigo-500" [style.width.%]="r.pct"></div>
        </div>
      </li>
    }
  </ul>
  `,
})
export class HBarChartComponent {
  data = input.required<HBarDatum[]>();
  ariaLabel = input('Ranking');
  format = input<(v: number) => string>(v => String(v));
  readonly rows = computed(() => {
    const max = Math.max(...this.data().map(d => d.value), 1);
    return this.data().map(d => ({ ...d, pct: Math.max((d.value / max) * 100, d.value > 0 ? 2 : 0) }));
  });
}
