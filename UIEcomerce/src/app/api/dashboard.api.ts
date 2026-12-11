import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from 'environments/environment';
import { ZReport } from './pos.api';

export interface DateFilter { from: string; to: string; }   // 'YYYY-MM-DD' en la zona del negocio

export interface SalesTotals { total: number; count: number; avgTicket: number; }
export interface DashSummary {
  range: { from: string; to: string; timeZone: string; currency: string };
  scope: 'own' | 'all';
  sales: SalesTotals;
  previous: SalesTotals & { from: string; to: string };
  byMethod: { method: string; amount: number; count: number }[];
  openCashes: number;
  leftover: { pendingAmount: number; pendingFrom: string | null; registeredAmount: number; registeredCount: number };
}
export interface HourlyData { hours: { hour: number; total: number; count: number }[]; peakHour: number | null; }
export interface Last7Data { days: { date: string; total: number; count: number }[]; }
export interface TopProduct { productId: string; name: string; quantity: number; }
export interface LowStockData {
  threshold: number; criticalThreshold: number; total: number; criticalCount: number;
  items: { productId: string; name: string; stock: number; level: 'critical' | 'low' }[];
}
export interface DifferencesData {
  total: number; count: number;
  items: { sessionId: string; cashier: string; closedAt: string; zNumber: number | null; expected: number; counted: number; difference: number; note: string | null }[];
}
export interface DashAlert { level: 'critical' | 'warning' | 'info'; code: string; message: string; }
export interface OpenCash {
  id: string; cashier: string; cashierName: string; openedAt: string; openingAmount: number;
  salesCount: number; salesTotal: number; cashSales: number; byMethod: Record<string, number>;
  expectedCash: number; leftoverAmount: number; status: 'ABIERTA'; canClose: boolean; canLeaveMoney: boolean;
}
export interface LeftoverRow {
  id: string; cashSessionId: string; cashier: string; amount: number; note: string | null; createdAt: string;
  sessionOpenedAt: string; sessionClosed: boolean; taken: boolean; discarded: boolean;
}
export interface AuditRow { id: string; action: string; entityType: string; entityId: string; actor: string; payload: Record<string, unknown> | null; createdAt: string; }
export interface CloseCashBody { closingAmount: number; note?: string; leftoverAmount?: number; }

/** Cliente del Dashboard del personal. El backend es la autoridad de permisos (403 si no corresponde). */
@Injectable({ providedIn: 'root' })
export class DashboardApi {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiURLlocal + 'dashboard';
  private params(f?: DateFilter) { return f ? new HttpParams().set('from', f.from).set('to', f.to) : new HttpParams(); }

  summary(f: DateFilter) { return this.http.get<DashSummary>(`${this.base}/summary`, { params: this.params(f) }); }
  hourly(f: DateFilter) { return this.http.get<HourlyData>(`${this.base}/charts/hourly`, { params: this.params(f) }); }
  last7(f: DateFilter) { return this.http.get<Last7Data>(`${this.base}/charts/last7`, { params: this.params(f) }); }
  topProducts(f: DateFilter) { return this.http.get<TopProduct[]>(`${this.base}/charts/top-products`, { params: this.params(f) }); }
  lowStock() { return this.http.get<LowStockData>(`${this.base}/low-stock`); }
  alerts(f: DateFilter) { return this.http.get<DashAlert[]>(`${this.base}/alerts`, { params: this.params(f) }); }
  differences(f: DateFilter) { return this.http.get<DifferencesData>(`${this.base}/differences`, { params: this.params(f) }); }
  audit(f: DateFilter) { return this.http.get<AuditRow[]>(`${this.base}/audit`, { params: this.params(f) }); }
  openCashes() { return this.http.get<OpenCash[]>(`${this.base}/cash/open`); }
  leftovers(f: DateFilter) { return this.http.get<LeftoverRow[]>(`${this.base}/leftovers`, { params: this.params(f) }); }
  closeCash(id: string, body: CloseCashBody) { return this.http.post<ZReport>(`${this.base}/cash/${id}/close`, body); }
  leaveMoney(id: string, body: { amount: number; note?: string }) {
    return this.http.post<{ id: string; amount: number; createdAt: string }>(`${this.base}/cash/${id}/leftover`, body);
  }
}
