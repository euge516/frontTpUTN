import { activeLot, computeTotals, stockOf, unitPrice } from './pricing';

const cfg = { taxRate: 0.21, shippingFlat: 1500, freeShippingThreshold: 50000 };

describe('pricing', () => {
  it('calcula subtotal, IVA, envío y total (igual que el backend)', () => {
    const t = computeTotals([{ unitPrice: 100.1, qty: 3 }], cfg);
    expect(t.subtotal).toBe(300.3);
    expect(t.tax).toBe(63.06);
    expect(t.shipping).toBe(1500);
    expect(t.total).toBe(1863.36);
  });
  it('envío gratis sobre el umbral y avisa cuánto falta', () => {
    expect(computeTotals([{ unitPrice: 25000, qty: 2 }], cfg).shipping).toBe(0);
    expect(computeTotals([{ unitPrice: 1000, qty: 1 }], cfg).missingForFreeShipping).toBe(49000);
  });
  it('sin envío en mostrador', () => {
    expect(computeTotals([{ unitPrice: 10, qty: 1 }], cfg, false).shipping).toBe(0);
  });
  it('elige el primer lote activo con stock y suma stock activo', () => {
    const p: any = { lots: [
      { State: 1, stock: 0, SalePrice: 5 },
      { State: 1, stock: 4, SalePrice: 7 },
      { State: 0, stock: 9, SalePrice: 9 },
    ] };
    expect(activeLot(p)?.SalePrice).toBe(7);
    expect(unitPrice(p)).toBe(7);
    expect(stockOf(p)).toBe(4);
  });
  it('no rompe con productos sin lotes', () => {
    expect(unitPrice({ lots: [] } as any)).toBe(0);
    expect(stockOf({ lots: undefined } as any)).toBe(0);
  });

  it('descuento: se aplica al subtotal antes del IVA (igual que el servidor)', () => {
    const t = computeTotals([{ unitPrice: 1000, qty: 2 }], { taxRate: 0.21, shippingFlat: 1500, freeShippingThreshold: 50000 }, false, 10);
    expect(t.discount).toBe(200);
    expect(t.tax).toBe(378);
    expect(t.total).toBe(2178);
  });
});
