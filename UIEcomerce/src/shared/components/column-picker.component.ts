import { ChangeDetectionStrategy, Component, ElementRef, HostListener, inject, input, output, signal } from '@angular/core';
import { ExportColumn } from 'shared/services/export.service';

/** Selector de columnas visibles (desplegable con casillas). Siempre queda al menos una columna. */
@Component({
  selector: 'app-column-picker',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
  <div class="relative">
    <button type="button" class="inline-flex items-center gap-2 h-11 px-3 rounded-lg border border-gray-300 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50"
            aria-haspopup="true" [attr.aria-expanded]="open()" (click)="open.set(!open())">
      <i class="fas fa-columns text-indigo-600" aria-hidden="true"></i> Columnas
      @if (hidden().length) { <span class="px-1.5 rounded-full bg-indigo-100 text-indigo-700 text-xs">{{ columns().length - hidden().length }}/{{ columns().length }}</span> }
    </button>
    @if (open()) {
      <div class="absolute right-0 z-30 mt-1 w-56 rounded-lg border border-gray-200 bg-white p-2 shadow-lg" role="group" aria-label="Columnas visibles">
        @for (c of columns(); track c.header) {
          <label class="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-gray-50 text-sm cursor-pointer">
            <input type="checkbox" [checked]="!hidden().includes(c.header)" [disabled]="isLast(c.header)" (change)="toggle(c.header)" />
            {{ c.header }}
          </label>
        }
        <button type="button" class="mt-1 w-full text-left px-2 py-1.5 text-xs text-indigo-600 hover:underline disabled:opacity-40"
                [disabled]="!hidden().length" (click)="hiddenChange.emit([])">Mostrar todas</button>
      </div>
    }
  </div>
  `,
})
export class ColumnPickerComponent {
  private readonly host = inject(ElementRef<HTMLElement>);

  columns = input.required<ExportColumn[]>();
  hidden = input<string[]>([]);
  hiddenChange = output<string[]>();
  readonly open = signal(false);

  /** La única columna visible no se puede ocultar. */
  isLast(header: string): boolean {
    return this.columns().length - this.hidden().length === 1 && !this.hidden().includes(header);
  }

  toggle(header: string): void {
    const h = this.hidden();
    this.hiddenChange.emit(h.includes(header) ? h.filter(x => x !== header) : [...h, header]);
  }

  @HostListener('document:click', ['$event'])
  onDocClick(e: Event): void { if (!this.host.nativeElement.contains(e.target)) this.open.set(false); }

  @HostListener('document:keydown.escape')
  onEsc(): void { this.open.set(false); }
}
