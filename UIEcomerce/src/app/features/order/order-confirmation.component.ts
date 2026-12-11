import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CheckoutApi, OrderView } from '@api/checkout.api';
import { ColumnPickerComponent } from 'shared/components/column-picker.component';
import { ExportColumn } from 'shared/services/export.service';
import { createColumnVisibility } from 'shared/utils/column-visibility';
import { environment } from 'environments/environment';
import { Totals } from 'shared/utils/pricing';
import { OrderSummaryComponent } from '../cart/order-summary.component';

@Component({
  selector: 'app-order-confirmation',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, RouterLink, OrderSummaryComponent, ColumnPickerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
  <section class="max-w-3xl mx-auto px-4 py-10">
    @if (order(); as o) {
      <div class="rounded-2xl bg-white p-8 shadow-sm text-center">
        <div class="text-5xl" aria-hidden="true">🐼</div>
        <h1 class="mt-4 text-3xl font-bold text-gray-900">¡Gracias por tu compra!</h1>
        <p class="mt-2 text-gray-600">Ya estamos preparando tu pedido. Te enviamos el detalle por correo.</p>

        <div class="mt-8 rounded-xl border-2 border-dashed border-[#605cbf] bg-indigo-50 p-6">
          <p class="text-xs uppercase tracking-widest text-[#605cbf]">Tu código de seguimiento</p>
          <p class="mt-2 text-3xl font-mono font-bold tracking-widest text-gray-900 select-all" data-testid="tracking-code">{{ o.trackingCode }}</p>
          <button type="button" (click)="copy(o.trackingCode)"
                  class="mt-4 px-4 py-2 rounded-lg bg-[#605cbf] text-white text-sm font-medium hover:bg-[#4d49a8]">
            {{ copied() ? '¡Copiado!' : 'Copiar código' }}
          </button>
        </div>

        <div class="mt-8 flex justify-end"><app-column-picker [columns]="detailColumns" [hidden]="cols.hidden()" (hiddenChange)="cols.hidden.set($event)" /></div>
        @if (show('Productos')) {
        <ul class="mt-2 text-left divide-y">
          @for (i of o.items; track $index) {
            <li class="flex justify-between py-2 text-sm text-gray-700">
              <span>{{ i.quantity }} × {{ i.name ?? 'Producto' }}</span>
              <span>{{ i.unitPrice * i.quantity | currency: currency }}</span>
            </li>
          }
        </ul>
        }
        @if (show('Resumen de importes')) { <div class="mt-6 text-left"><app-order-summary [totals]="totals(o)" /></div> }
        @if (show('Resumen de importes') && o.pointsRedeemed) {
          <dl class="mt-3 text-left text-sm space-y-1 rounded-xl bg-indigo-50 p-4">
            <div class="flex justify-between text-indigo-800"><dt>Pagado con puntos ({{ o.pointsRedeemed }})</dt><dd>-{{ o.pointsValue | currency: currency }}</dd></div>
            <div class="flex justify-between font-bold text-gray-900"><dt>Pagado con tarjeta</dt><dd>{{ o.paid | currency: currency }}</dd></div>
          </dl>
        }

        <a routerLink="/products/products" class="inline-block mt-8 px-6 py-3 rounded-lg bg-[#605cbf] text-white font-medium hover:bg-[#4d49a8]">
          Seguir comprando
        </a>
      </div>
    } @else if (notFound()) {
      <p class="text-center text-gray-700">No encontramos ese pedido.</p>
    } @else {
      <p class="text-center text-gray-500">Cargando pedido…</p>
    }
  </section>
  `,
})
export default class OrderConfirmationComponent implements OnInit {
  private readonly api = inject(CheckoutApi);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);


  /** Datos que el usuario puede ocultar (se recuerdan en el navegador). */
  readonly detailColumns: ExportColumn[] = [
    { header: 'Productos', value: () => '' },
    { header: 'Resumen de importes', value: () => '' },
  ];
  readonly cols = createColumnVisibility(() => this.detailColumns, 'ecommerce-confirmacion');
  readonly show = (header: string) => !this.cols.hidden().includes(header);

  readonly currency = environment.currency;
  readonly order = signal<OrderView | null>(null);
  readonly notFound = signal(false);
  readonly copied = signal(false);

  totals = (o: OrderView): Totals =>
    ({ subtotal: o.subtotal, tax: o.tax, shipping: o.shipping, total: o.total, missingForFreeShipping: 0 });

  ngOnInit(): void {
    // Viene del checkout con la orden en el state; si recargan, se vuelve a pedir al servidor.
    const fromState = this.router.getCurrentNavigation()?.extras.state?.['order'] ?? history.state?.order;
    if (fromState?.trackingCode) { this.order.set(fromState); return; }

    this.api.getOrder(this.route.snapshot.paramMap.get('code') ?? '').subscribe({
      next: o => this.order.set(o),
      error: () => this.notFound.set(true),
    });
  }

  async copy(code: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(code);
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    } catch { /* el código además es seleccionable con un clic */ }
  }
}
