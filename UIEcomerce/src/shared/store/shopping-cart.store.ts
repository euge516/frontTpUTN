import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withHooks, withMethods, withState } from '@ngrx/signals';
import { ToastrService } from 'ngx-toastr';
import { environment } from 'environments/environment';
import { Product } from 'shared/models/product';
import { computeTotals, stockOf, unitPrice } from 'shared/utils/pricing';

export interface CartState {
  products: Product[];
}

export const CART_STORAGE_KEY = 'panda.cart.v1';
const initialState: CartState = { products: [] };

function load(): Product[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function save(products: Product[]) {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(products));
  } catch { /* storage lleno o deshabilitado: el carrito sigue funcionando en memoria */ }
}

const withSubTotal = (p: Product, qty: number): Product =>
  ({ ...p, qty, subTotal: Math.round(unitPrice(p) * qty * 100) / 100 });

/**
 * Carrito de compras. Sin sesión funciona igual (carrito local persistido);
 * el login se exige recién al pagar. Estado inmutable.
 */
export const CartStore = signalStore(
  { providedIn: 'root' },
  withState<CartState>(initialState),
  withComputed(({ products }) => ({
    productsCount: computed(() => products().reduce((acc, p) => acc + p.qty, 0)),
    /** Subtotal sin impuestos ni envío. */
    totalAmount: computed(() => products().reduce((acc, p) => acc + unitPrice(p) * p.qty, 0)),
    totals: computed(() => computeTotals(
      products().map(p => ({ unitPrice: unitPrice(p), qty: p.qty })),
      environment.pricing,
    )),
  })),
  withMethods(({ products, ...store }, toastr = inject(ToastrService)) => {
    const commit = (next: Product[]) => { patchState(store, { products: next }); save(next); };

    return {
      /** Devuelve false si no hay stock suficiente. */
      addToCart(product: Product, quantity = 1): boolean {
        const stock = stockOf(product);
        const current = products().find(p => p.Id === product.Id);
        const desired = (current?.qty ?? 0) + quantity;

        if (stock <= 0) { toastr.warning('Producto agotado', 'Panda'); return false; }
        if (desired > stock) {
          toastr.warning(`Solo quedan ${stock} unidades`, 'Panda');
          return false;
        }
        commit(current
          ? products().map(p => p.Id === product.Id ? withSubTotal(product, desired) : p)
          : [...products(), withSubTotal(product, desired)]);
        toastr.success('Producto agregado al carrito', 'Panda');
        return true;
      },

      /** Cambia la cantidad (validando 1..stock). Devuelve la cantidad efectiva. */
      setQuantity(id: string, quantity: number): number {
        const item = products().find(p => p.Id === id);
        if (!item) return 0;
        const stock = stockOf(item);
        const qty = Math.max(1, Math.min(Math.floor(Number(quantity)) || 1, stock));
        if (qty < Math.floor(Number(quantity))) toastr.warning(`Solo quedan ${stock} unidades`, 'Panda');
        commit(products().map(p => p.Id === id ? withSubTotal(p, qty) : p));
        return qty;
      },

      removeFromCart(id: string) {
        commit(products().filter(p => p.Id !== id));
        toastr.info('Producto eliminado', 'Panda');
      },

      clearCart(silent = false) {
        commit([]);
        if (!silent) toastr.info('Carrito vacío', 'Panda');
      },
    };
  }),
  withHooks({
    onInit: (store) => patchState(store, { products: load() }),
  }),
);
