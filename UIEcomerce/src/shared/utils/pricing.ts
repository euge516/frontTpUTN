import { Product } from 'shared/models/product';
import { Lot } from 'shared/models/lot.interface';

/** Debe coincidir con TAX_RATE / SHIPPING_FLAT / FREE_SHIPPING_THRESHOLD del backend.
 *  El servidor es la autoridad; esto es solo la vista previa instantánea del carrito. */
export interface PricingConfig {
  taxRate: number;
  shippingFlat: number;
  freeShippingThreshold: number;
}

export interface Totals {
  subtotal: number;
  tax: number;
  shipping: number;
  /** Descuento sobre el subtotal (antes de IVA). */
  discount?: number;
  total: number;
  /** Cuánto falta para envío gratis (0 si ya lo tiene o no aplica). */
  missingForFreeShipping: number;
}

const toCents = (n: number) => Math.round(n * 100);

/** Lote vendible: primero activo con stock (mismo criterio que el backend). */
export function activeLot(product: Pick<Product, 'lots'>): Lot | undefined {
  const lots = product.lots ?? [];
  return lots.find(l => (l.State ?? 1) === 1 && Number(l.stock) > 0) ?? lots[0];
}

export const unitPrice = (p: Pick<Product, 'lots'>): number => Number(activeLot(p)?.SalePrice ?? 0);

export const stockOf = (p: Pick<Product, 'lots'>): number =>
  (p.lots ?? []).filter(l => (l.State ?? 1) === 1).reduce((acc, l) => acc + Number(l.stock), 0);

export function computeTotals(
  lines: { unitPrice: number; qty: number }[],
  cfg: PricingConfig,
  shippingApplies = true,
  discountPercent = 0,
): Totals {
  const subtotalC = lines.reduce((acc, l) => acc + toCents(l.unitPrice) * l.qty, 0);
  const pct = Math.min(100, Math.max(0, discountPercent));
  const discC = Math.round(subtotalC * pct / 100);
  const taxC = Math.round((subtotalC - discC) * cfg.taxRate);
  const free = subtotalC >= toCents(cfg.freeShippingThreshold);
  const shipC = shippingApplies && subtotalC > 0 && !free ? toCents(cfg.shippingFlat) : 0;
  return {
    subtotal: subtotalC / 100,
    tax: taxC / 100,
    shipping: shipC / 100,
    discount: discC / 100,
    total: (subtotalC - discC + taxC + shipC) / 100,
    missingForFreeShipping:
      shippingApplies && subtotalC > 0 && !free ? (toCents(cfg.freeShippingThreshold) - subtotalC) / 100 : 0,
  };
}
