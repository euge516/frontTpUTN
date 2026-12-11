import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

export type WidgetState = 'loading' | 'error' | 'forbidden' | 'empty' | 'ready';

/**
 * Tarjeta base del Dashboard: título + cuerpo proyectado, con los 4 estados estándar
 * (cargando, error con reintento, sin permisos y vacío). Si `interactive`, toda la tarjeta es un botón.
 */
@Component({
  selector: 'app-widget',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
  <section class="h-full rounded-xl bg-white shadow-sm border border-gray-100 p-4 flex flex-col"
           [class.cursor-pointer]="interactive() && state() === 'ready'"
           [class.hover:shadow-md]="interactive() && state() === 'ready'"
           [attr.role]="interactive() && state() === 'ready' ? 'button' : null"
           [attr.tabindex]="interactive() && state() === 'ready' ? 0 : null"
           [attr.aria-label]="interactive() && state() === 'ready' ? title() + ': ver detalle' : null"
           (click)="onActivate()" (keydown.enter)="onActivate()" (keydown.space)="$event.preventDefault(); onActivate()">
    <header class="flex items-center justify-between gap-2">
      <h2 class="text-sm font-medium text-gray-500">{{ title() }}</h2>
      @if (interactive() && state() === 'ready') { <span class="text-xs text-indigo-600 whitespace-nowrap" aria-hidden="true">Ver detalle ›</span> }
    </header>

    <div class="mt-2 flex-1 min-h-[3rem]" [attr.aria-busy]="state() === 'loading'">
      @switch (state()) {
        @case ('loading') {
          <div class="animate-pulse space-y-2" role="status" aria-label="Cargando">
            <div class="h-7 w-2/3 rounded bg-gray-200"></div><div class="h-3 w-1/2 rounded bg-gray-100"></div>
          </div>
        }
        @case ('error') {
          <div role="alert" class="text-sm text-red-700">
            <p>{{ errorMessage() || 'No se pudo cargar.' }}</p>
            <button type="button" class="mt-1 underline" (click)="$event.stopPropagation(); retry.emit()">Reintentar</button>
          </div>
        }
        @case ('forbidden') { <p class="text-sm text-gray-500">No tenés permiso para ver este dato.</p> }
        @case ('empty') { <p class="text-sm text-gray-500">{{ emptyText() }}</p> }
        @default { <ng-content /> }
      }
    </div>
  </section>
  `,
})
export class WidgetComponent {
  title = input.required<string>();
  state = input<WidgetState>('ready');
  errorMessage = input('');
  emptyText = input('Sin datos para el período seleccionado.');
  interactive = input(false);
  retry = output<void>();
  activated = output<void>();

  onActivate(): void { if (this.interactive() && this.state() === 'ready') this.activated.emit(); }
}
