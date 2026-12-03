import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from 'environments/environment';

export type OrderStatus = 'PENDIENTE' | 'EN_PREPARACION' | 'EN_CAMINO' | 'FINALIZADO';
export const ORDER_STATUSES: OrderStatus[] = ['PENDIENTE', 'EN_PREPARACION', 'EN_CAMINO', 'FINALIZADO'];
export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  PENDIENTE: 'Pendiente', EN_PREPARACION: 'En preparación', EN_CAMINO: 'En camino', FINALIZADO: 'Finalizado',
};

export interface OnlineOrder {
  id: string; trackingCode: string; status: OrderStatus; statusUpdatedAt: string | null;
  createdAt: string; total: number; customer: string; email: string | null; pointsEarned: number;
  items: { productId: string; name: string; imageUrl: string | null; quantity: number; unitPrice: number }[];
}
export interface PointsInfo {
  balance: number; pointValue: number;
  history: { kind: 'EARN' | 'REDEEM'; points: number; createdAt: string; expiresAt: string }[];
}

@Injectable({ providedIn: 'root' })
export class OrdersApi {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiURLlocal;

  mine() { return this.http.get<OnlineOrder[]>(`${this.base}orders/mine`); }
  all(status?: OrderStatus) {
    return this.http.get<OnlineOrder[]>(`${this.base}orders`, { params: status ? { status } : {} });
  }
  setStatus(id: string, status: OrderStatus) {
    return this.http.patch<{ saleId: string; trackingCode: string; status: OrderStatus }>(
      `${this.base}orders/${id}/status`, { status });
  }
  points() { return this.http.get<PointsInfo>(`${this.base}loyalty/me`); }
}
