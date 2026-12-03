import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PosApi, PosProduct } from '@api/pos.api';
import { ColumnPickerComponent } from 'shared/components/column-picker.component';
import { ExportColumn } from 'shared/services/export.service';
import { createColumnVisibility } from 'shared/utils/column-visibility';
import { environment } from 'environments/environment';

/** Consulta de precios: solo lectura (precio y stock). No permite vender. */
@Component({
  selector: 'app-price-check',
  standalone: true,
  imports: [CurrencyPipe, FormsModule, ColumnPickerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
  <div class="max-w-3xl mx-auto">
    <h1 class="text-xl font-bold text-gray-900">Consulta de Precios</h1>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <p class="text-sm text-gray-500">Solo consulta: desde acá no se puede vender.</p>
      <app-column-picker [columns]="priceColumns" [hidden]="cols.hidden()" (hiddenChange)="cols.hidden.set($event)" />
    </div>
    <input type="search" [ngModel]="query()" (ngModelChange)="onQuery($event)" autofocus
           placeholder="Código de barras o nombre…" aria-label="Buscar producto"
           class="mt-3 w-full rounded-lg border border-gray-300 px-4 py-3 text-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
    @if (error()) { <p role="alert" class="mt-2 text-red-700 text-sm">{{ error() }}</p> }
    <ul class="mt-4 space-y-2">
      @for (p of results(); track p.id) {
        <li class="flex items-center gap-4 rounded-xl bg-white p-3 shadow-sm">
          @if (p.imageUrl && show('Imagen')) { <img [src]="p.imageUrl" [alt]="p.name" class="w-16 h-16 object-cover rounded" /> }
          <div class="flex-1 min-w-0">
            <p class="font-semibold truncate">{{ p.name }}</p>
            @if (show('Código')) { <p class="text-xs text-gray-500">Código {{ p.code }}</p> }
          </div>
          <div class="text-right">
            <p class="text-xl font-bold text-indigo-700">{{ p.priceWithTax | currency: currency }}</p>
            @if (show('Precio sin IVA')) { <p class="text-xs text-gray-500">{{ p.price | currency: currency }} + IVA</p> }
            @if (show('Stock')) { <p class="text-sm" [class.text-red-600]="p.stock === 0">{{ p.stock === 0 ? 'Agotado' : 'Stock: ' + p.stock }}</p> }
          </div>
        </li>
      } @empty { @if (searched()) { <li class="text-center text-gray-400 py-8">Sin resultados</li> } }
    </ul>
  </div>
  `,
})
export default class PriceCheckComponent {
  private readonly api = inject(PosApi);
  readonly currency = environment.currency;
  /** Datos que se pueden ocultar (se recuerdan en el navegador). */
  readonly priceColumns: ExportColumn[] = [
    { header: 'Imagen', value: () => '' },
    { header: 'Código', value: () => '' },
    { header: 'Precio sin IVA', value: () => '' },
    { header: 'Stock', value: () => '' },
  ];
  readonly cols = createColumnVisibility(() => this.priceColumns, 'pos-consulta-precios');
  readonly show = (header: string) => !this.cols.hidden().includes(header);

  readonly query = signal('');
  readonly results = signal<PosProduct[]>([]);
  readonly searched = signal(false);
  readonly error = signal('');
  private timer?: ReturnType<typeof setTimeout>;

  onQuery(v: string): void {
    this.query.set(v);
    clearTimeout(this.timer);
    if (!v.trim()) { this.results.set([]); this.searched.set(false); return; }
    this.timer = setTimeout(() => this.api.searchProducts(v.trim()).subscribe({
      next: l => { this.results.set(l); this.searched.set(true); this.error.set(''); },
      error: e => this.error.set(e?.message ?? 'No se pudo consultar'),
    }), 250);
  }
}
