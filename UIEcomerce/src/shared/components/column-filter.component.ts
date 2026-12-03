import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ColumnFilters } from 'shared/pipes/column-filter.pipe';

/** Campo de filtro de una columna. Va dentro de una celda de la fila de filtros de la tabla. */
@Component({
  selector: 'app-column-filter',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <input type="search" [value]="filters()[key()] ?? ''" (input)="set($any($event.target).value)"
           placeholder="Filtrar…" [attr.aria-label]="'Filtrar por ' + (label() || key())"
           class="w-full h-9 rounded-md border border-gray-300 bg-white px-2 text-xs font-normal normal-case tracking-normal text-gray-900 placeholder-gray-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-300" />
  `,
})
export class ColumnFilterComponent {
  key = input.required<string>();
  label = input('');
  filters = input<ColumnFilters>({});
  filtersChange = output<ColumnFilters>();

  set(value: string): void {
    this.filtersChange.emit({ ...this.filters(), [this.key()]: value });
  }
}
