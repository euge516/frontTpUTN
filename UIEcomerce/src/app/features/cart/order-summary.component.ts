import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { environment } from 'environments/environment';
import { Totals } from 'shared/utils/pricing';
import { ColumnPickerComponent } from 'shared/components/column-picker.component';
import { ExportColumn } from 'shared/services/export.service';
import { createColumnVisibility } from 'shared/utils/column-visibility';

/** Resumen del pedido reutilizado en carrito y checkout: nunca hay "costos sorpresa". */
@Component({
  selector: 'app-order-summary',
  standalone: true,
  imports: [CurrencyPipe, ColumnPickerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
  <aside class="rounded-xl bg-white p-6 shadow-sm lg:sticky lg:top-24" aria-label="Resumen del pedido">
    <div class="flex items-center justify-between gap-2">
      <h2 class="text-lg font-bold text-gray-900">Resumen del pedido</h2>
      <app-column-picker [columns]="lines" [hidden]="cols.hidden()" (hiddenChange)="cols.hidden.set($event)" />
    </div>
    <dl class="mt-4 space-y-2 text-sm text-gray-700">
      @if (show('Subtotal')) { <div class="flex justify-between"><dt>Subtotal</dt><dd>{{ totals().subtotal | currency: currency }}</dd></div> }
      @if (show('Impuestos (IVA)')) { <div class="flex justify-between"><dt>Impuestos (IVA)</dt><dd>{{ totals().tax | currency: currency }}</dd></div> }
      @if (show('Envío')) {
      <div class="flex justify-between">
        <dt>Envío</dt>
        <dd>{{ totals().shipping === 0 ? 'Gratis' : (totals().shipping | currency: currency) }}</dd>
      </div>
      }
      <div class="flex justify-between pt-3 border-t text-lg font-bold text-gray-900">
        <dt>Total</dt><dd>{{ totals().total | currency: currency }}</dd>
      </div>
    </dl>
    @if (totals().missingForFreeShipping > 0) {
      <p class="mt-3 text-xs text-indigo-700">
        Sumá {{ totals().missingForFreeShipping | currency: currency }} más y el envío es gratis.
      </p>
    }
    <ng-content />
  </aside>
  `,
})
export class OrderSummaryComponent {
  totals = input.required<Totals>();
  readonly currency = environment.currency;

  /** El Total siempre se muestra; el resto se puede ocultar. */
  readonly lines: ExportColumn[] = [
    { header: 'Subtotal', value: () => '' },
    { header: 'Impuestos (IVA)', value: () => '' },
    { header: 'Envío', value: () => '' },
  ];
  readonly cols = createColumnVisibility(() => this.lines, 'ecommerce-resumen');
  readonly show = (header: string) => !this.cols.hidden().includes(header);
}
