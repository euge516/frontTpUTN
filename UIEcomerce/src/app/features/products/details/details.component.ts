import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ProductsService } from '@api/products.service';
import { environment } from 'environments/environment';
import { ColumnPickerComponent } from 'shared/components/column-picker.component';
import { ExportColumn } from 'shared/services/export.service';
import { CartStore } from 'shared/store/shopping-cart.store';
import { stockOf, unitPrice } from 'shared/utils/pricing';
import { createColumnVisibility } from 'shared/utils/column-visibility';

/** Detalle de un producto (`/products/products/:id`). Usa el catálogo ya cargado. */
@Component({
  selector: 'app-details',
  standalone: true,
  imports: [CurrencyPipe, RouterLink, ColumnPickerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './details.component.html',
  styleUrls: ['./details.component.scss'],
})
export class DetailsComponent {
  /** Viene de la ruta (`withComponentInputBinding`). */
  readonly productId = input<string>('', { alias: 'id' });

  private readonly productsSvc = inject(ProductsService);
  private readonly cartStore = inject(CartStore);
  readonly currency = environment.currency;

  readonly product = computed(() => this.productsSvc.products().find(p => p.Id === this.productId()));
  readonly loading = computed(() => this.productsSvc.products().length === 0);
  readonly price = computed(() => { const p = this.product(); return p ? unitPrice(p) : 0; });
  readonly stock = computed(() => { const p = this.product(); return p ? stockOf(p) : 0; });

  readonly detailColumns: ExportColumn[] = [
    { header: 'Imagen', value: () => '' },
    { header: 'Categoría', value: () => '' },
    { header: 'Descripción', value: () => '' },
    { header: 'Precio', value: () => '' },
    { header: 'Disponibilidad', value: () => '' },
  ];
  readonly cols = createColumnVisibility(() => this.detailColumns, 'ecommerce-detalle');
  readonly show = (header: string) => !this.cols.hidden().includes(header);

  onAddToCart(): void {
    const p = this.product();
    if (p && this.stock() > 0) this.cartStore.addToCart(p);
  }
}
