import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, Output, input, signal, computed } from '@angular/core';
import { environment } from 'environments/environment';
import { Product } from 'shared/models/product';
import { stockOf, unitPrice } from 'shared/utils/pricing';

@Component({
  selector: 'app-card',
  standalone: true,
  imports: [CurrencyPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
  <article class="h-full flex flex-col overflow-hidden rounded-xl bg-white shadow-sm hover:shadow-xl transition">
    @if (show('Imagen')) {
    <img class="w-full h-48 object-cover"
         [src]="product().ImageUrl" [alt]="imageAlt()" loading="lazy" width="400" height="192" />
    }

    <div class="flex flex-col flex-1 p-4">
      @if (show('Categoría')) { <p class="text-xs tracking-widest text-gray-500 uppercase">{{ product().SubCategory?.Name }}</p> }
      <h2 class="mt-1 text-lg font-semibold text-gray-900">{{ product().Name }}</h2>

      <!-- máx. 2 líneas -->
      @if (show('Descripción')) { <p class="mt-2 text-sm text-gray-600 line-clamp-2 min-h-[2.5rem]">{{ product().Description }}</p> }
      <button type="button" (click)="open.set(true)"
              class="self-start mt-1 text-sm font-medium text-indigo-700 hover:underline focus:outline-none focus:ring-2 focus:ring-indigo-400 rounded">
        Ver más
      </button>

      <div class="mt-auto pt-4">
        <p class="text-2xl font-bold text-gray-900">{{ price() | currency: currency }}</p>
        @if (show('Disponibilidad') || stock() === 0) {
        <p class="text-xs" [class.text-red-600]="stock() === 0" [class.text-gray-500]="stock() > 0">
          {{ stock() === 0 ? 'Agotado' : stock() <= 5 ? '¡Últimas ' + stock() + ' unidades!' : 'En stock' }}
        </p>
        }
        <button type="button" (click)="onAddToCart()" [disabled]="stock() === 0"
                class="mt-3 w-full px-4 py-2 rounded-lg font-medium text-white bg-[#605cbf] hover:bg-[#4d49a8] disabled:bg-gray-300 disabled:cursor-not-allowed focus:outline-none focus:ring-4 focus:ring-indigo-300">
          Agregar al carrito
        </button>
      </div>
    </div>
  </article>

  @if (open()) {
    <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
         role="dialog" aria-modal="true" [attr.aria-label]="'Detalle de ' + product().Name"
         (click)="open.set(false)" (keydown.escape)="open.set(false)">
      <div class="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl" (click)="$event.stopPropagation()">
        <div class="flex items-start justify-between gap-4">
          <h3 class="text-xl font-bold text-gray-900">{{ product().Name }}</h3>
          <button type="button" (click)="open.set(false)" aria-label="Cerrar"
                  class="text-2xl leading-none text-gray-500 hover:text-gray-900">×</button>
        </div>
        <img class="w-full h-56 object-cover rounded-lg mt-4" [src]="product().ImageUrl" [alt]="imageAlt()" loading="lazy" />
        <p class="mt-4 text-gray-700 whitespace-pre-line">{{ product().Description || 'Sin descripción disponible.' }}</p>
        <dl class="mt-4 grid grid-cols-2 gap-2 text-sm text-gray-600">
          @if (product().Presentation?.Name) { <dt>Presentación</dt><dd class="font-medium">{{ product().Presentation?.Name }}</dd> }
          @if (product().Supplier?.CompanyName) { <dt>Proveedor</dt><dd class="font-medium">{{ product().Supplier.CompanyName }}</dd> }
          <dt>Stock</dt><dd class="font-medium">{{ stock() }}</dd>
        </dl>
        <div class="mt-6 flex items-center justify-between">
          <span class="text-2xl font-bold">{{ price() | currency: currency }}</span>
          <button type="button" (click)="onAddToCart(); open.set(false)" [disabled]="stock() === 0"
                  class="px-5 py-2 rounded-lg text-white bg-[#605cbf] hover:bg-[#4d49a8] disabled:bg-gray-300">
            Agregar al carrito
          </button>
        </div>
      </div>
    </div>
  }
  `,
})
export class CardComponent {
  product = input.required<Product>();
  /** Datos de la tarjeta ocultos por el usuario (Imagen, Categoría, Descripción, Disponibilidad). */
  hidden = input<string[]>([]);
  readonly show = (h: string) => !this.hidden().includes(h);
  @Output() addCartEvent = new EventEmitter<Product>();

  readonly currency = environment.currency;
  readonly open = signal(false);
  readonly price = computed(() => unitPrice(this.product()));
  readonly stock = computed(() => stockOf(this.product()));
  readonly imageAlt = computed(() => {
    const p = this.product();
    return `Foto de ${p.Name}${p.SubCategory?.Name ? ' (' + p.SubCategory.Name + ')' : ''}`;
  });

  onAddToCart(): void {
    this.addCartEvent.emit(this.product());
  }
}
