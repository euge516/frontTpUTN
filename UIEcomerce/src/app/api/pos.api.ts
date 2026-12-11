import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from 'environments/environment';
import { CartLinePayload } from './checkout.api';

export type PosPaymentMethod = 'CASH' | 'CARD_POS' | 'TRANSFER';

export interface PosProduct {
  id: string; name: string; imageUrl: string | null; code: string;
  price: number; priceWithTax: number; stock: number;
}
export interface TicketData {
  company: { name: string; legalName: string; taxId: string; address: string; phone: string };
  number: string; date: string; cashier: string;
  items: { name: string; quantity: number; unitPrice: number; subtotal: number }[];
  subtotal: number; discount: number; tax: number; total: number;
  /** Cliente identificado en el mostrador (puntos) y lo cobrado en el medio de pago. */
  customer?: { userName: string; pointsEarned: number; pointsRedeemed: number; pointsValue: number; balance: number };
  toPay: number;
  paymentMethod: string; amountReceived?: number; change?: number;
  currency: string; reprint: boolean;
}
export interface PosCustomer { userName: string; fullName: string; balance: number; pointValue: number; }
export interface TicketSummary { number: string; total: number; createdAt: string; cashier: string; method: string | null; }
export interface CashCurrent {
  open: boolean; sessionId?: string; openedAt?: string; openingAmount?: number; salesCount: number; total: number;
  byMethod: Record<string, number>; sales: { code: string; total: number; createdAt: string; method: string | null }[];
}
export interface ZReport {
  /** Solo en cierres con conteo (Dashboard). */
  openingAmount?: number; expectedCash?: number; closingAmount?: number | null; difference?: number | null;
  closedBy?: string; leftoverAmount?: number;
  zNumber: number; cashier: string; openedAt: string; closedAt: string; salesCount: number;
  discountTotal: number; taxTotal: number; total: number; byMethod: Record<string, number>;
}

export const METHOD_LABEL: Record<string, string> = {
  CASH: 'Efectivo', CARD_POS: 'Tarjeta', TRANSFER: 'Transferencia', STRIPE_CARD: 'Tarjeta online', POINTS: 'Puntos',
};

@Injectable({ providedIn: 'root' })
export class PosApi {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiURLlocal + 'pos';

  searchProducts(q: string) { return this.http.get<PosProduct[]>(`${this.base}/products`, { params: { q } }); }
  sell(items: CartLinePayload[], paymentMethod: PosPaymentMethod, amountReceived?: number, discountPercent = 0,
       customer?: { userName: string; redeemPoints: number }) {
    return this.http.post<TicketData>(`${this.base}/sales`, {
      items, paymentMethod, amountReceived, discountPercent,
      customerUserName: customer?.userName, redeemPoints: customer?.redeemPoints,
    });
  }
  /** Busca un cliente por usuario y devuelve su saldo de puntos. */
  customer(userName: string) {
    return this.http.get<PosCustomer>(`${environment.apiURLlocal}loyalty/customer/${encodeURIComponent(userName)}`);
  }
  cashCurrent() { return this.http.get<CashCurrent>(`${this.base}/cash/current`); }
  openCash(openingAmount: number) { return this.http.post<CashCurrent>(`${this.base}/cash/open`, { openingAmount }); }
  closeCash() { return this.http.post<ZReport>(`${this.base}/cash/close`, {}); }
  tickets() { return this.http.get<TicketSummary[]>(`${this.base}/tickets`); }
  ticket(number: string) { return this.http.get<TicketData>(`${this.base}/tickets/${encodeURIComponent(number)}`); }
}
