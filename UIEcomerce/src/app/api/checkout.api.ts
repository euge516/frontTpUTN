import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from 'environments/environment';

export interface CartLinePayload { productId: string; quantity: number; }

export interface OrderBreakdown {
  items: { productId: string; name: string; imageUrl: string | null; quantity: number; unitPrice: number; subtotal: number }[];
  subtotal: number; tax: number; shipping: number; total: number; currency: string;
}
export interface PointsInfo { balance: number; pointValue: number; maxRedeem: number; redeemed: number; redeemValue: number; toPay: number; }
export interface IntentResponse extends OrderBreakdown { clientSecret: string; paymentIntentId: string; points: PointsInfo; }

export interface OrderView {
  trackingCode: string; total: number; subtotal: number; tax: number; shipping: number;
  currency: string; createdAt: string;
  /** Puntos canjeados en la compra, su valor y lo pagado con tarjeta. */
  pointsRedeemed?: number; pointsValue?: number; paid?: number;
  items: { name?: string; productId?: string; quantity: number; unitPrice: number }[];
}

/** Llamadas al backend de checkout. Los precios NUNCA viajan desde el navegador: solo id + cantidad. */
@Injectable({ providedIn: 'root' })
export class CheckoutApi {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiURLlocal + 'checkout';

  /** Clave de idempotencia por sesión de pago: reintentos/doble clic no duplican el cobro. */
  private idempotencyKey(): string {
    const k = 'panda.idem';
    let v = sessionStorage.getItem(k);
    if (!v) { v = crypto.randomUUID(); sessionStorage.setItem(k, v); }
    return v;
  }
  resetIdempotencyKey(): void { sessionStorage.removeItem('panda.idem'); }

  createIntent(items: CartLinePayload[], redeemPoints = 0) {
    return this.http.post<IntentResponse>(`${this.base}/intent`, { items, redeemPoints },
      { headers: new HttpHeaders({ 'Idempotency-Key': this.idempotencyKey() }) });
  }
  confirm(paymentIntentId: string) {
    return this.http.post<OrderView>(`${this.base}/confirm`, { paymentIntentId });
  }
  getOrder(code: string) {
    return this.http.get<OrderView>(`${this.base}/orders/${encodeURIComponent(code)}`);
  }
}
