import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { environment } from 'environments/environment';
import { ColumnPickerComponent } from 'shared/components/column-picker.component';
import { ExportColumn } from 'shared/services/export.service';
import { CartStore } from 'shared/store/shopping-cart.store';
import { createColumnVisibility } from 'shared/utils/column-visibility';
import { stockOf, unitPrice } from 'shared/utils/pricing';
import { OrderSummaryComponent } from './order-summary.component';

@Component({
  selector: 'app-cart',
  standalone: true,
  imports: [CurrencyPipe, RouterLink, OrderSummaryComponent, ColumnPickerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
  <section class="max-w-6xl mx-auto px-4 py-8">
    <div class="flex flex-wrap items-end justify-between gap-3 mb-6">
      <div>
        <h1 class="text-3xl font-bold text-gray-900">Tu carrito</h1>
        <p class="text-sm text-gray-500" aria-live="polite">
          {{ cart.productsCount() }} {{ cart.productsCount() === 1 ? 'unidad' : 'unidades' }}
          · {{ cart.products().length }} {{ cart.products().length === 1 ? 'producto' : 'productos' }}
        </p>
      </div>
      @if (cart.products().length) {
        <app-column-picker [columns]="cartColumns" [hidden]="cols.hidden()" (hiddenChange)="cols.hidden.set($event)" />
      }
    </div>

    @if (cart.products().length === 0) {
      <div class="rounded-2xl bg-white p-12 text-center shadow-sm border border-gray-100">
        <div class="text-6xl" aria-hidden="true">🛒</div>
        <p class="mt-4 text-xl font-semibold text-gray-800">Tu carrito está vacío</p>
        <p class="mt-1 text-gray-500">Sumá productos y volvé para finalizar tu compra.</p>
        <a routerLink="/products/products"
           class="inline-block mt-6 px-6 py-3 rounded-lg bg-[#605cbf] text-white font-medium hover:bg-[#4d49a8]">
          Explorar los productos
        </a>
      </div>
    } @else {
      <div class="grid gap-8 lg:grid-cols-3 items-start">
        <div class="lg:col-span-2">
          <div class="rounded-2xl bg-white shadow-sm border border-gray-100 overflow-x-auto">
            <table class="w-full text-sm" [class]="cols.hiddenClass()">
              <thead class="bg-gray-50 text-left text-xs uppercase tracking-wider text-gray-500">
                <tr>
                  <th scope="col" class="px-4 py-3 font-semibold">Producto</th>
                  <th scope="col" class="px-4 py-3 font-semibold text-right">Precio unitario</th>
                  <th scope="col" class="px-4 py-3 font-semibold text-center">Cantidad</th>
                  <th scope="col" class="px-4 py-3 font-semibold text-right">Subtotal</th>
                  <th scope="col" class="px-4 py-3"><span class="sr-only">Acciones</span></th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-100">
                @for (item of cart.products(); track item.Id) {
                  <tr class="align-middle">
                    <td class="px-4 py-4">
                      <div class="flex items-center gap-3 min-w-[12rem]">
                        @if (show('Imagen')) {
                          <img [src]="item.ImageUrl" [alt]="'Foto de ' + item.Name" loading="lazy" width="64" height="64"
                               class="w-16 h-16 rounded-lg object-cover flex-shrink-0" />
                        }
                        <div class="min-w-0">
                          <p class="font-semibold text-gray-900 truncate">{{ item.Name }}</p>
                          @if (show('Disponibles')) { <p class="text-xs text-gray-500">Disponibles: {{ stock(item) }}</p> }
                        </div>
                      </div>
                    </td>
                    <td class="px-4 py-4 text-right whitespace-nowrap text-gray-700">{{ price(item) | currency: currency }}</td>
                    <td class="px-4 py-4">
                      <div class="mx-auto inline-flex items-center rounded-full border border-gray-300 bg-white">
                        <button type="button" class="w-9 h-9 text-lg rounded-l-full hover:bg-gray-100 disabled:opacity-40 disabled:hover:bg-transparent"
                                [attr.aria-label]="'Quitar una unidad de ' + item.Name"
                                [disabled]="item.qty <= 1" (click)="cart.setQuantity(item.Id, item.qty - 1)">−</button>
                        <input type="number" min="1" [max]="stock(item)" [value]="item.qty"
                               [attr.aria-label]="'Cantidad de ' + item.Name"
                               class="w-12 h-9 text-center border-x border-gray-200 focus:outline-none focus:bg-indigo-50"
                               (change)="onQty(item.Id, $event)" (keydown.enter)="onQty(item.Id, $event)" />
                        <button type="button" class="w-9 h-9 text-lg rounded-r-full hover:bg-gray-100 disabled:opacity-40 disabled:hover:bg-transparent"
                                [attr.aria-label]="'Agregar una unidad de ' + item.Name"
                                [disabled]="item.qty >= stock(item)" (click)="cart.setQuantity(item.Id, item.qty + 1)">+</button>
                      </div>
                    </td>
                    <td class="px-4 py-4 text-right whitespace-nowrap font-bold text-gray-900" aria-live="polite">{{ item.subTotal | currency: currency }}</td>
                    <td class="px-4 py-4 text-right">
                      <button type="button" class="p-2 rounded-lg text-red-600 hover:bg-red-50" title="Eliminar del carrito"
                              [attr.aria-label]="'Eliminar ' + item.Name + ' del carrito'" (click)="cart.removeFromCart(item.Id)">🗑</button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <div class="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
            <a routerLink="/products/products" class="text-indigo-700 hover:underline">← Seguir comprando</a>
            <button type="button" class="text-gray-500 hover:text-red-600 hover:underline" (click)="cart.clearCart()">Vaciar carrito</button>
          </div>
        </div>

        <app-order-summary [totals]="cart.totals()">
          <button type="button" (click)="buy()"
                  class="mt-6 w-full py-3 rounded-lg bg-[#605cbf] text-white text-lg font-bold hover:bg-[#4d49a8] focus:outline-none focus:ring-4 focus:ring-indigo-300">
            Comprar
          </button>
          <p class="mt-3 text-xs text-gray-500 text-center">Pago seguro con Stripe. Necesitás una cuenta para finalizar.</p>
        </app-order-summary>
      </div>
    }
  </section>
  `,
})
export class CartComponent {
  readonly cart = inject(CartStore);
  private readonly router = inject(Router);
  readonly currency = environment.currency;
  readonly price = unitPrice;
  readonly stock = stockOf;

  /** Columnas/datos que el cliente puede ocultar (Producto, Cantidad y Eliminar siempre se ven). */
  readonly cartColumns: ExportColumn[] = [
    { header: 'Imagen', value: () => '' },
    { header: 'Precio unitario', tableIndex: 2, value: () => '' },
    { header: 'Disponibles', value: () => '' },
    { header: 'Subtotal', tableIndex: 4, value: () => '' },
  ];
  readonly cols = createColumnVisibility(() => this.cartColumns, 'ecommerce-carrito');
  readonly show = (header: string) => !this.cols.hidden().includes(header);

  onQty(id: string, ev: Event): void {
    const input = ev.target as HTMLInputElement;
    // setQuantity devuelve la cantidad efectiva (ya validada contra stock); la reflejamos en el input.
    input.value = String(this.cart.setQuantity(id, Number(input.value)));
  }

  /** El AuthGuard del checkout lleva al login con returnUrl y vuelve acá. */
  buy(): void {
    this.router.navigate(['/products/checkout']);
  }
}
