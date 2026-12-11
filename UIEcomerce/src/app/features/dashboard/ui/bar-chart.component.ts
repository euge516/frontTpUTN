import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export interface BarDatum { label: string; value: number; highlight?: boolean; }

/** Barras verticales en SVG (sin dependencias). Pensado para series cortas: 24 horas o 7 días. */
@Component({
  selector: 'app-bar-chart',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
  <svg [attr.viewBox]="'0 0 ' + width + ' ' + height" class="w-full h-48" role="img" [attr.aria-label]="ariaLabel()">
    <line [attr.x1]="0" [attr.x2]="width" [attr.y1]="baseY" [attr.y2]="baseY" stroke="#e5e7eb" />
    @for (b of bars(); track b.label) {
      <g>
        <title>{{ b.label }}: {{ format()(b.value) }}</title>
        <rect [attr.x]="b.x" [attr.y]="b.y" [attr.width]="b.w" [attr.height]="b.h" rx="2"
              [attr.fill]="b.highlight ? '#4f46e5' : '#a5b4fc'" />
        @if (b.showLabel) {
          <text [attr.x]="b.x + b.w / 2" [attr.y]="height - 4" text-anchor="middle" font-size="9" fill="#6b7280">{{ b.label }}</text>
        }
      </g>
    }
  </svg>
  <table class="sr-only"><caption>{{ ariaLabel() }}</caption>
    <tbody>@for (d of data(); track d.label) { <tr><th scope="row">{{ d.label }}</th><td>{{ format()(d.value) }}</td></tr> }</tbody>
  </table>
  `,
})
export class BarChartComponent {
  data = input.required<BarDatum[]>();
  ariaLabel = input('Gráfico de barras');
  format = input<(v: number) => string>(v => String(v));
  /** Mostrar una etiqueta de cada N barras (24 horas → 3). */
  labelEvery = input(1);

  readonly width = 320;
  readonly height = 190;
  readonly baseY = 170;
  readonly bars = computed(() => {
    const d = this.data();
    const max = Math.max(...d.map(x => x.value), 1);
    const slot = this.width / Math.max(d.length, 1);
    const w = Math.max(slot * 0.7, 2);
    return d.map((x, i) => {
      const h = (x.value / max) * (this.baseY - 12);
      return {
        label: x.label, value: x.value, highlight: x.highlight,
        x: i * slot + (slot - w) / 2, w, h: x.value > 0 ? Math.max(h, 2) : 0, y: this.baseY - (x.value > 0 ? Math.max(h, 2) : 0),
        showLabel: i % this.labelEvery() === 0,
      };
    });
  });
}
