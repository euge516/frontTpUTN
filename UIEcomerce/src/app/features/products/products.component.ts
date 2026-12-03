import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { ColumnPickerComponent } from 'shared/components/column-picker.component';
import { ExportColumn } from 'shared/services/export.service';
import { createColumnVisibility } from 'shared/utils/column-visibility';
import { CardComponent } from './card/card.component';
import { ProductsService } from '@api/products.service';
import { CategoriesService } from '@api/category.service';
import { Product } from 'shared/models/product';
import { CartStore } from 'shared/store/shopping-cart.store';

/** Catálogo. `?category=<id>` filtra por la categoría elegida en el menú (o en las pastillas de arriba). */
@Component({
  selector: 'app-products',
  standalone: true,
  imports: [CardComponent, RouterLink, ColumnPickerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="max-w-7xl mx-auto px-4 py-8">
      <h1 class="text-3xl font-bold text-gray-900">{{ current()?.Name ?? 'Nuestros productos' }}</h1>
      @if (current()?.Description) { <p class="mt-1 text-gray-500">{{ current()!.Description }}</p> }

      <div class="mt-4 flex flex-wrap items-start justify-between gap-3">
      <nav class="flex flex-wrap gap-2" aria-label="Filtrar por categoría">
        <a [routerLink]="[]" [queryParams]="{}" class="px-3 py-1.5 rounded-full text-sm border transition"
           [class.bg-indigo-600]="!categoryId()" [class.text-white]="!categoryId()" [class.border-indigo-600]="!categoryId()"
           [class.border-gray-300]="categoryId()" [class.hover:bg-gray-100]="categoryId()">Todas</a>
        @for (c of categories(); track c.Id) {
          <a [routerLink]="[]" [queryParams]="{ category: c.Id }" class="px-3 py-1.5 rounded-full text-sm border transition"
             [class.bg-indigo-600]="categoryId() === c.Id" [class.text-white]="categoryId() === c.Id" [class.border-indigo-600]="categoryId() === c.Id"
             [class.border-gray-300]="categoryId() !== c.Id" [class.hover:bg-gray-100]="categoryId() !== c.Id">{{ c.Name }}</a>
        }
      </nav>
      <app-column-picker [columns]="cardColumns" [hidden]="cols.hidden()" (hiddenChange)="cols.hidden.set($event)" />
      </div>

      <p class="mt-4 text-sm text-gray-500" aria-live="polite">{{ visible().length }} producto(s)</p>

      @if (allProducts().length === 0) {
        <p class="mt-6 text-gray-500">Cargando productos…</p>
      } @else if (visible().length === 0) {
        <div class="mt-8 rounded-xl border border-dashed border-gray-300 p-10 text-center text-gray-500">
          No hay productos en esta categoría todavía.
          <a [routerLink]="[]" [queryParams]="{}" class="block mt-2 text-indigo-600 hover:underline">Ver todos los productos</a>
        </div>
      }
      <div class="mt-4 grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        @for (product of visible(); track product.Id) {
          <app-card [product]="product" [hidden]="cols.hidden()" (addCartEvent)="onAddToCart($event)" />
        }
      </div>
    </section>
  `,
})
export class ProductsComponent {
  private readonly productSvc = inject(ProductsService);
  private readonly cartStore = inject(CartStore);
  private readonly route = inject(ActivatedRoute);


  /** Datos que el usuario puede ocultar (se recuerdan en el navegador). */
  readonly cardColumns: ExportColumn[] = [
    { header: 'Imagen', value: () => '' },
    { header: 'Categoría', value: () => '' },
    { header: 'Descripción', value: () => '' },
    { header: 'Disponibilidad', value: () => '' },
  ];
  readonly cols = createColumnVisibility(() => this.cardColumns, 'ecommerce-catalogo');
  readonly show = (header: string) => !this.cols.hidden().includes(header);

  readonly categories = inject(CategoriesService).categories;
  readonly allProducts = this.productSvc.products;

  readonly categoryId = toSignal(
    this.route.queryParamMap.pipe(map(p => p.get('category') ?? '')), { initialValue: '' });

  readonly current = computed(() => this.categories().find(c => c.Id === this.categoryId()) ?? null);

  readonly visible = computed(() => {
    const id = this.categoryId();
    const all = this.allProducts();
    return id ? all.filter(p => p.SubCategory?.CategoryId === id) : all;
  });

  onAddToCart(product: Product): void {
    this.cartStore.addToCart(product);
  }
}
