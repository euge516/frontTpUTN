import { TestBed } from '@angular/core/testing';
import { ToastrService } from 'ngx-toastr';
import { CART_STORAGE_KEY, CartStore } from './shopping-cart.store';

const product = (id: string, price: number, stock: number): any => ({
  Id: id, Name: 'P' + id, qty: 0,
  lots: [{ State: 1, stock, SalePrice: price }],
});

describe('CartStore', () => {
  let store: InstanceType<typeof CartStore>;
  const toastr = jasmine.createSpyObj('ToastrService', ['success', 'info', 'warning']);

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [{ provide: ToastrService, useValue: toastr }] });
    store = TestBed.inject(CartStore);
  });

  it('agregar actualiza el contador sin recargar', () => {
    store.addToCart(product('1', 100, 5));
    store.addToCart(product('1', 100, 5));
    store.addToCart(product('2', 50, 5));
    expect(store.productsCount()).toBe(3);
    expect(store.totalAmount()).toBe(250);
  });

  it('no deja superar el stock disponible', () => {
    const p = product('1', 10, 2);
    expect(store.addToCart(p, 2)).toBeTrue();
    expect(store.addToCart(p)).toBeFalse();
    expect(store.productsCount()).toBe(2);
  });

  it('no agrega productos agotados', () => {
    expect(store.addToCart(product('1', 10, 0))).toBeFalse();
    expect(store.productsCount()).toBe(0);
  });

  it('setQuantity limita entre 1 y stock', () => {
    store.addToCart(product('1', 10, 3));
    expect(store.setQuantity('1', 99)).toBe(3);
    expect(store.setQuantity('1', 0)).toBe(1);
    expect(store.productsCount()).toBe(1);
  });

  it('persiste en localStorage y quitar/vaciar funcionan', () => {
    store.addToCart(product('1', 10, 3));
    expect(JSON.parse(localStorage.getItem(CART_STORAGE_KEY)!).length).toBe(1);
    store.removeFromCart('1');
    expect(store.productsCount()).toBe(0);
    store.addToCart(product('2', 10, 3));
    store.clearCart(true);
    expect(JSON.parse(localStorage.getItem(CART_STORAGE_KEY)!)).toEqual([]);
  });

  it('totales incluyen IVA y envío', () => {
    store.addToCart(product('1', 1000, 5));
    const t = store.totals();
    expect(t.subtotal).toBe(1000);
    expect(t.tax).toBe(210);
    expect(t.shipping).toBe(1500);
    expect(t.total).toBe(2710);
  });

  it("al aumentar la cantidad se actualiza esa línea (subtotal) y el contador global", () => {
    store.addToCart(product("1", 100, 10));
    store.addToCart(product("2", 50, 10));
    store.setQuantity("1", 4);
    const line = store.products().find(p => p.Id === "1")!;
    expect(line.qty).toBe(4);
    expect(line.subTotal).toBe(400);
    expect(store.products().find(p => p.Id === "2")!.subTotal).toBe(50);   // la otra línea no cambia
    expect(store.productsCount()).toBe(5);
    expect(store.totalAmount()).toBe(450);
  });

  it("al eliminar todos los productos el contador global vuelve a 0", () => {
    store.addToCart(product("1", 100, 10), 3);
    store.addToCart(product("2", 50, 10), 2);
    expect(store.productsCount()).toBe(5);
    store.removeFromCart("1");
    expect(store.productsCount()).toBe(2);
    store.removeFromCart("2");
    expect(store.productsCount()).toBe(0);
    expect(store.totalAmount()).toBe(0);
    expect(store.totals().total).toBe(0);
    expect(store.products()).toEqual([]);
  });
});
