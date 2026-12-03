import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

/** Paginador reutilizable de las tablas de los ABM (anterior/siguiente, números con elipsis y tamaño de página). */
@Component({
  selector: 'app-table-pager',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
  @if (total() > 0) {
    <nav class="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-gray-200 bg-white text-sm text-gray-600" aria-label="Paginación">
      <div class="flex items-center gap-3">
        <span>Mostrando <b>{{ from() }}–{{ to() }}</b> de <b>{{ total() }}</b></span>
        <label class="flex items-center gap-1">Por página
          <select class="rounded-lg border border-gray-300 bg-white px-2 py-1" [value]="pageSize()" (change)="pageSizeChange.emit(+$any($event.target).value)">
            @for (s of sizes; track s) { <option [value]="s" [selected]="s === pageSize()">{{ s }}</option> }
          </select>
        </label>
      </div>

      <div class="flex items-center gap-1">
        <button type="button" class="px-3 py-1.5 rounded-lg border border-gray-300 hover:bg-gray-100 disabled:opacity-40 disabled:hover:bg-transparent"
                [disabled]="current() === 1" (click)="pageChange.emit(current() - 1)">Anterior</button>
        @for (p of pages(); track $index) {
          @if (p === 0) { <span class="px-2" aria-hidden="true">…</span> }
          @else {
            <button type="button" class="min-w-9 px-2 py-1.5 rounded-lg border"
                    [class.bg-indigo-600]="p === current()" [class.text-white]="p === current()" [class.border-indigo-600]="p === current()"
                    [class.border-gray-300]="p !== current()" [class.hover:bg-gray-100]="p !== current()"
                    [attr.aria-current]="p === current() ? 'page' : null" [attr.aria-label]="'Página ' + p"
                    (click)="pageChange.emit(p)">{{ p }}</button>
          }
        }
        <button type="button" class="px-3 py-1.5 rounded-lg border border-gray-300 hover:bg-gray-100 disabled:opacity-40 disabled:hover:bg-transparent"
                [disabled]="current() === last()" (click)="pageChange.emit(current() + 1)">Siguiente</button>
      </div>
    </nav>
  }
  `,
})
export class TablePagerComponent {
  total = input(0);
  page = input(1);
  pageSize = input(10);
  pageChange = output<number>();
  pageSizeChange = output<number>();

  readonly sizes = [5, 10, 25, 50];
  readonly last = computed(() => Math.max(1, Math.ceil(this.total() / Math.max(1, this.pageSize()))));
  /** Página efectiva (acotada, igual que el pipe `paginate`). */
  readonly current = computed(() => Math.min(Math.max(1, this.page()), this.last()));
  readonly from = computed(() => (this.current() - 1) * this.pageSize() + 1);
  readonly to = computed(() => Math.min(this.total(), this.current() * this.pageSize()));

  /** 1 … 4 5 6 … 20 (el 0 representa la elipsis). */
  readonly pages = computed(() => {
    const last = this.last(), cur = this.current();
    if (last <= 7) return Array.from({ length: last }, (_, i) => i + 1);
    const set = new Set([1, last, cur - 1, cur, cur + 1].filter(n => n >= 1 && n <= last));
    const sorted = [...set].sort((a, b) => a - b);
    const out: number[] = [];
    sorted.forEach((n, i) => { if (i && n - sorted[i - 1] > 1) out.push(0); out.push(n); });
    return out;
  });
}
