import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

/** Buscador reutilizable para las tablas de los ABM. */
@Component({
  selector: 'app-table-search',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
  <div class="flex flex-wrap items-center justify-between gap-2">
    <div class="relative w-full sm:max-w-sm">
      <span class="absolute inset-y-0 left-3 flex items-center text-gray-400 pointer-events-none" aria-hidden="true"><i class="fas fa-search"></i></span>
      <input type="search" [value]="value()" (input)="valueChange.emit($any($event.target).value)"
             [placeholder]="placeholder()" [attr.aria-label]="placeholder()"
             class="w-full h-11 rounded-lg border border-gray-300 bg-white pl-10 pr-3 text-gray-900 placeholder-gray-400 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200" />
    </div>
    <div class="flex items-center gap-4">
    <p class="text-sm text-gray-500" aria-live="polite">
      @if (value().trim()) { {{ count() }} resultado(s) · <button type="button" class="text-indigo-600 hover:underline" (click)="valueChange.emit('')">Limpiar</button> }
      @else { {{ count() }} registro(s) }
    </p>
    <ng-content />
    </div>
  </div>
  `,
})
export class TableSearchComponent {
  value = input('');
  count = input(0);
  placeholder = input('Buscar…');
  valueChange = output<string>();
}
