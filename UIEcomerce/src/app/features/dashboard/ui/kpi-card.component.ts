import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { WidgetComponent, WidgetState } from './widget.component';

/** Tarjeta KPI: valor principal, comparativo opcional (% vs período anterior) y una línea de contexto. */
@Component({
  selector: 'app-kpi-card',
  standalone: true,
  imports: [WidgetComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
  <app-widget [title]="title()" [state]="state()" [errorMessage]="errorMessage()" [emptyText]="emptyText()"
              [interactive]="interactive()" (retry)="retry.emit()" (activated)="activated.emit()">
    <p class="text-2xl font-bold text-gray-900">{{ value() }}</p>
    @if (hasVariation()) {
      <p class="mt-1 text-xs font-medium" [class]="variationClass()">
        <span aria-hidden="true">{{ (variation()! >= 0) ? '▲' : '▼' }}</span>
        {{ variationText() }} <span class="text-gray-500 font-normal">{{ compareLabel() }}</span>
      </p>
    } @else if (variationUnknown()) {
      <p class="mt-1 text-xs text-gray-500">Sin base de comparación {{ compareLabel() }}</p>
    }
    @if (hint()) { <p class="mt-1 text-xs text-gray-500">{{ hint() }}</p> }
  </app-widget>
  `,
})
export class KpiCardComponent {
  title = input.required<string>();
  value = input<string | null>('—');
  /** % vs período anterior; null = sin base; undefined = no aplica. */
  variation = input<number | null | undefined>(undefined);
  compareLabel = input('vs. período anterior');
  hint = input('');
  state = input<WidgetState>('ready');
  errorMessage = input('');
  emptyText = input('Sin datos.');
  interactive = input(false);
  retry = output<void>();
  activated = output<void>();

  readonly hasVariation = computed(() => typeof this.variation() === 'number');
  readonly variationUnknown = computed(() => this.variation() === null);
  readonly variationText = computed(() => `${Math.abs(this.variation() ?? 0).toLocaleString('es-AR')} %`);
  readonly variationClass = computed(() => (this.variation() ?? 0) >= 0 ? 'text-green-700' : 'text-red-700');
}
