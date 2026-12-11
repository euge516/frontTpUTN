import { ChangeDetectionStrategy, Component, HostListener, input, output } from '@angular/core';

/** Panel lateral modal accesible: Esc y clic en el fondo lo cierran; en mobile ocupa todo el ancho. */
@Component({
  selector: 'app-side-drawer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
  @if (open()) {
    <div class="fixed inset-0 z-50 flex justify-end">
      <div class="absolute inset-0 bg-black/50" (click)="closed.emit()" aria-hidden="true"></div>
      <aside role="dialog" aria-modal="true" [attr.aria-label]="title()"
             class="relative w-full max-w-2xl h-full bg-gray-50 shadow-xl flex flex-col">
        <header class="flex items-center justify-between px-5 h-14 bg-white border-b">
          <h2 class="font-bold text-gray-900">{{ title() }}</h2>
          <button type="button" class="text-2xl leading-none px-2" aria-label="Cerrar" (click)="closed.emit()">×</button>
        </header>
        <div class="flex-1 overflow-y-auto p-5"><ng-content /></div>
      </aside>
    </div>
  }
  `,
})
export class SideDrawerComponent {
  open = input(false);
  title = input.required<string>();
  closed = output<void>();
  @HostListener('document:keydown.escape') onEsc(): void { if (this.open()) this.closed.emit(); }
}
