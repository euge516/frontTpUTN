import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { AuditRow, DashAlert, DashboardApi, DashSummary, DateFilter, DifferencesData, HourlyData, Last7Data, LowStockData, TopProduct } from '@api/dashboard.api';
import { METHOD_LABEL } from '@api/pos.api';
import { environment } from 'environments/environment';
import { ADMIN_ROLES } from 'shared/config/role-routes';
import { AuthService } from 'shared/services/auth.service';
import { OpenCashDrawerComponent } from './cash/open-cash-drawer.component';
import { MoneyPipe } from './ui/money.pipe';
import { Res, initial, todayKey, track, variation, viewState } from './dashboard.utils';
import { BarChartComponent, BarDatum } from './ui/bar-chart.component';
import { HBarChartComponent } from './ui/hbar-chart.component';
import { KpiCardComponent } from './ui/kpi-card.component';
import { WidgetComponent } from './ui/widget.component';

/**
 * Dashboard del personal interno (reemplaza "Inicio" para EMPLEADO / ADMIN). Cada tarjeta y gráfica
 * carga por separado: si una falla, el resto sigue funcionando. Los datos los acota el backend por rol.
 */
@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [MoneyPipe, DatePipe, WidgetComponent, KpiCardComponent, BarChartComponent, HBarChartComponent, OpenCashDrawerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
  <div class="max-w-6xl mx-auto">
    <header class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="text-xl font-bold text-gray-900">Dashboard</h1>
        <p class="text-sm text-gray-500">
          {{ isAdmin() ? 'Todas las cajas y ventas' : 'Tu caja y tus ventas' }} · zona horaria {{ tz() }}
          @if (updatedAt()) { · actualizado {{ updatedAt() | date: 'HH:mm:ss' }} }
        </p>
      </div>
      <div class="flex flex-wrap items-end gap-2 text-sm">
        <label class="flex flex-col">Desde
          <input type="date" class="rounded border p-1.5" [value]="filter().from" [max]="filter().to" (change)="setFrom($any($event.target).value)" />
        </label>
        <label class="flex flex-col">Hasta
          <input type="date" class="rounded border p-1.5" [value]="filter().to" [min]="filter().from" [max]="today" (change)="setTo($any($event.target).value)" />
        </label>
        <button type="button" class="px-3 py-2 rounded border" (click)="setToday()">Hoy</button>
        <button type="button" class="px-3 py-2 rounded bg-indigo-600 text-white" (click)="reload()">Actualizar</button>
      </div>
    </header>

    @if (alerts().data?.length) {
      <ul class="mt-4 space-y-2" aria-label="Alertas operativas">
        @for (a of alerts().data; track a.code) {
          <li class="rounded-lg border px-3 py-2 text-sm" [class]="alertClass(a)" [attr.role]="a.level === 'critical' ? 'alert' : 'status'">{{ a.message }}</li>
        }
      </ul>
    }

    <!-- KPIs -->
    <div class="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <app-kpi-card [title]="isToday() ? 'Ventas del día' : 'Ventas del período'" [state]="sState()" [errorMessage]="summary().error" (retry)="loadSummary()"
                    [value]="(summary().data?.sales?.total ?? 0) | money" [variation]="varTotal()" [compareLabel]="compareLabel()"
                    emptyText="Todavía no hay ventas en el período." />
      <app-kpi-card title="Transacciones" [state]="sState()" [errorMessage]="summary().error" (retry)="loadSummary()"
                    [value]="'' + (summary().data?.sales?.count ?? 0)" [variation]="varCount()" [compareLabel]="compareLabel()" />
      <app-kpi-card title="Ticket promedio" [state]="sState()" [errorMessage]="summary().error" (retry)="loadSummary()"
                    [value]="(summary().data?.sales?.avgTicket ?? 0) | money" [variation]="varAvg()" [compareLabel]="compareLabel()" />
      <app-kpi-card title="Cajas abiertas" [state]="cashState()" [errorMessage]="summary().error" (retry)="loadSummary()"
                    [value]="'' + (summary().data?.openCashes ?? 0)" hint="Tocá para ver el detalle y operar"
                    [interactive]="true" (activated)="openDrawer('open')" />
      <app-kpi-card title="Dinero dejado para el próximo cajero" [state]="cashState()" [errorMessage]="summary().error" (retry)="loadSummary()"
                    [value]="(summary().data?.leftover?.pendingAmount ?? 0) | money"
                    [hint]="leftoverHint()" [interactive]="true" (activated)="openDrawer('leftovers')" />
      @if (isAdmin()) {
        <app-kpi-card title="Cajas con diferencia" [state]="diffState()" [errorMessage]="diffs().error" (retry)="loadDiffs()"
                      [value]="'' + (diffs().data?.count ?? 0)" emptyText="Ningún cierre con diferencia en el período."
                      [hint]="diffs().data?.count ? 'Neto: ' + fmtMoney(diffs().data!.total) : ''" />
      }
    </div>

    <!-- Gráficas -->
    <div class="mt-4 grid gap-3 lg:grid-cols-2">
      <app-widget title="Ventas por hora" [state]="state(hourly(), hourlyEmpty)" [errorMessage]="hourly().error" (retry)="loadHourly()" emptyText="Sin ventas en el período.">
        <app-bar-chart [data]="hourBars()" [format]="fmtMoney" [labelEvery]="3" ariaLabel="Ventas por hora del día" />
        @if (hourly().data?.peakHour !== null) { <p class="text-xs text-gray-500">Hora pico: <b>{{ hourly().data?.peakHour }}:00 h</b></p> }
      </app-widget>
      <app-widget title="Ventas de los últimos 7 días" [state]="state(last7(), last7Empty)" [errorMessage]="last7().error" (retry)="loadLast7()" emptyText="Sin ventas en los últimos 7 días.">
        <app-bar-chart [data]="dayBars()" [format]="fmtMoney" ariaLabel="Ventas de los últimos 7 días" />
      </app-widget>
      <app-widget title="Ventas por método de pago" [state]="state(summary(), methodsEmpty)" [errorMessage]="summary().error" (retry)="loadSummary()" emptyText="Sin cobros en el período.">
        <app-hbar-chart [data]="methodBars()" [format]="fmtMoney" ariaLabel="Ventas por método de pago" />
      </app-widget>
      <app-widget title="Productos más vendidos" [state]="state(top(), topEmpty)" [errorMessage]="top().error" (retry)="loadTop()" emptyText="Sin productos vendidos en el período.">
        <app-hbar-chart [data]="topBars()" [format]="fmtUnits" ariaLabel="Productos más vendidos" />
      </app-widget>
    </div>

    <!-- Stock y (admin) diferencias / auditoría -->
    <div class="mt-4 grid gap-3 lg:grid-cols-2">
      <app-widget title="Stock bajo o crítico" [state]="state(stock(), stockEmpty)" [errorMessage]="stock().error" (retry)="loadStock()" emptyText="Ningún producto con stock bajo.">
        <ul class="divide-y text-sm">
          @for (p of stock().data?.items; track p.productId) {
            <li class="flex items-center justify-between gap-2 py-1.5">
              <span class="truncate">{{ p.name }}</span>
              <span class="flex items-center gap-2 shrink-0">
                <b>{{ p.stock }}</b>
                <span class="text-xs rounded-full px-2 py-0.5" [class]="p.level === 'critical' ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'">{{ p.level === 'critical' ? 'Crítico' : 'Bajo' }}</span>
              </span>
            </li>
          }
        </ul>
        @if ((stock().data?.total ?? 0) > (stock().data?.items?.length ?? 0)) { <p class="mt-1 text-xs text-gray-500">Mostrando los {{ stock().data?.items?.length }} más urgentes de {{ stock().data?.total }}.</p> }
      </app-widget>

      @if (isAdmin()) {
        <app-widget title="Cierres con diferencia" [state]="diffState()" [errorMessage]="diffs().error" (retry)="loadDiffs()" emptyText="Ningún cierre con diferencia en el período.">
          <ul class="divide-y text-sm">
            @for (d of diffs().data?.items; track d.sessionId) {
              <li class="py-1.5">
                <div class="flex justify-between"><span>{{ d.cashier }} · {{ d.closedAt | date: 'dd/MM HH:mm' }}</span>
                  <b [class]="d.difference < 0 ? 'text-red-700' : 'text-amber-700'">{{ d.difference | money }}</b></div>
                <p class="text-xs text-gray-500">Esperado {{ d.expected | money }} · contado {{ d.counted | money }}{{ d.note ? ' · ' + d.note : '' }}</p>
              </li>
            }
          </ul>
        </app-widget>
        <div class="lg:col-span-2">
          <app-widget title="Auditoría de caja" [state]="state(audit(), auditEmpty)" [errorMessage]="audit().error" (retry)="loadAudit()" emptyText="Sin movimientos auditados en el período.">
            <div class="overflow-x-auto">
              <table class="w-full text-sm">
                <thead class="text-left text-gray-500"><tr><th class="p-1.5">Fecha</th><th class="p-1.5">Acción</th><th class="p-1.5">Usuario</th><th class="p-1.5">Detalle</th></tr></thead>
                <tbody class="divide-y">
                  @for (r of auditTop(); track r.id) {
                    <tr><td class="p-1.5 whitespace-nowrap">{{ r.createdAt | date: 'dd/MM HH:mm' }}</td><td class="p-1.5">{{ actionLabel(r.action) }}</td>
                        <td class="p-1.5">{{ r.actor }}</td><td class="p-1.5 text-gray-600">{{ detail(r) }}</td></tr>
                  }
                </tbody>
              </table>
            </div>
          </app-widget>
        </div>
      }
    </div>
  </div>

  <app-open-cash-drawer [open]="drawerOpen()" [startTab]="drawerTab()" [filter]="filter()" (closed)="drawerOpen.set(false)" (changed)="onCashChanged()" />
  `,
})
export default class DashboardComponent {
  private readonly api = inject(DashboardApi);
  private readonly auth = inject(AuthService);

  readonly currency = environment.currency;
  readonly today = todayKey();
  readonly isAdmin = computed(() => this.auth.hasAnyRole(ADMIN_ROLES));

  readonly filter = signal<DateFilter>({ from: this.today, to: this.today });
  readonly updatedAt = signal<Date | null>(null);
  readonly drawerOpen = signal(false);
  readonly drawerTab = signal<'open' | 'leftovers'>('open');

  readonly summary = signal<Res<DashSummary>>(initial());
  readonly hourly = signal<Res<HourlyData>>(initial());
  readonly last7 = signal<Res<Last7Data>>(initial());
  readonly top = signal<Res<TopProduct[]>>(initial());
  readonly stock = signal<Res<LowStockData>>(initial());
  readonly alerts = signal<Res<DashAlert[]>>(initial());
  readonly diffs = signal<Res<DifferencesData>>(initial());
  readonly audit = signal<Res<AuditRow[]>>(initial());

  readonly tz = computed(() => this.summary().data?.range.timeZone ?? '—');
  readonly isToday = computed(() => this.filter().from === this.today && this.filter().to === this.today);
  readonly compareLabel = computed(() => (this.isToday() ? 'vs. ayer' : 'vs. período anterior'));

  readonly fmtMoney = (v: number) => new Intl.NumberFormat('es-AR', { style: 'currency', currency: this.currency, maximumFractionDigits: 0 }).format(v);
  readonly fmtUnits = (v: number) => `${v} u.`;

  // Estados (vacío = definición por widget)
  readonly hourlyEmpty = (d: HourlyData) => d.hours.every(h => h.total === 0);
  readonly last7Empty = (d: Last7Data) => d.days.every(x => x.total === 0);
  readonly methodsEmpty = (d: DashSummary) => d.byMethod.length === 0;
  readonly topEmpty = (d: TopProduct[]) => d.length === 0;
  readonly stockEmpty = (d: LowStockData) => d.items.length === 0;
  readonly auditEmpty = (d: AuditRow[]) => d.length === 0;
  state = viewState;
  readonly sState = computed(() => viewState(this.summary(), () => false));
  readonly cashState = this.sState;
  readonly diffState = computed(() => viewState(this.diffs(), d => d.count === 0));

  readonly varTotal = computed(() => this.vs(s => s.sales.total, s => s.previous.total));
  readonly varCount = computed(() => this.vs(s => s.sales.count, s => s.previous.count));
  readonly varAvg = computed(() => this.vs(s => s.sales.avgTicket, s => s.previous.avgTicket));
  private vs(cur: (s: DashSummary) => number, prev: (s: DashSummary) => number): number | null | undefined {
    const s = this.summary().data;
    return s ? variation(cur(s), prev(s)) : undefined;
  }
  readonly leftoverHint = computed(() => {
    const l = this.summary().data?.leftover;
    if (!l) return '';
    const from = l.pendingFrom ? `Dejado por ${l.pendingFrom}. ` : 'Nadie dejó dinero para el próximo turno. ';
    return `${from}Registrado en el período: ${this.fmtMoney(l.registeredAmount)} (${l.registeredCount}).`;
  });

  readonly hourBars = computed<BarDatum[]>(() => (this.hourly().data?.hours ?? []).map(h => ({ label: `${h.hour}h`, value: h.total, highlight: h.hour === this.hourly().data?.peakHour })));
  readonly dayBars = computed<BarDatum[]>(() => {
    const days = this.last7().data?.days ?? [];
    return days.map((d, i) => ({ label: `${d.date.slice(8, 10)}/${d.date.slice(5, 7)}`, value: d.total, highlight: i === days.length - 1 }));
  });
  readonly methodBars = computed(() => (this.summary().data?.byMethod ?? []).map(m => ({ label: METHOD_LABEL[m.method] ?? m.method, value: m.amount })));
  readonly topBars = computed(() => (this.top().data ?? []).map(p => ({ label: p.name, value: p.quantity })));
  readonly auditTop = computed(() => (this.audit().data ?? []).slice(0, 15));

  constructor() {
    this.reload();
    // Refresco automático cada 60 s (solo con la pestaña visible).
    const id = setInterval(() => { if (!document.hidden) this.reload(); }, 60_000);
    inject(DestroyRef).onDestroy(() => clearInterval(id));
  }

  reload(): void {
    this.loadSummary(); this.loadHourly(); this.loadLast7(); this.loadTop(); this.loadStock(); this.loadAlerts();
    if (this.isAdmin()) { this.loadDiffs(); this.loadAudit(); }
    this.updatedAt.set(new Date());
  }
  loadSummary() { track(this.summary, this.api.summary(this.filter())); }
  loadHourly() { track(this.hourly, this.api.hourly(this.filter())); }
  loadLast7() { track(this.last7, this.api.last7(this.filter())); }
  loadTop() { track(this.top, this.api.topProducts(this.filter())); }
  loadStock() { track(this.stock, this.api.lowStock()); }
  loadAlerts() { track(this.alerts, this.api.alerts(this.filter())); }
  loadDiffs() { track(this.diffs, this.api.differences(this.filter())); }
  loadAudit() { track(this.audit, this.api.audit(this.filter())); }

  setFrom(v: string): void { if (v) this.applyFilter({ from: v, to: v > this.filter().to ? v : this.filter().to }); }
  setTo(v: string): void { if (v) this.applyFilter({ from: v < this.filter().from ? v : this.filter().from, to: v > this.today ? this.today : v }); }
  setToday(): void { this.applyFilter({ from: this.today, to: this.today }); }
  private applyFilter(f: DateFilter): void { this.filter.set(f); this.reload(); }

  openDrawer(tab: 'open' | 'leftovers'): void { this.drawerTab.set(tab); this.drawerOpen.set(true); }
  onCashChanged(): void { this.loadSummary(); this.loadAlerts(); if (this.isAdmin()) { this.loadDiffs(); this.loadAudit(); } }

  alertClass(a: DashAlert): string {
    return a.level === 'critical' ? 'bg-red-50 border-red-200 text-red-900'
      : a.level === 'warning' ? 'bg-amber-50 border-amber-200 text-amber-900' : 'bg-sky-50 border-sky-200 text-sky-900';
  }
  actionLabel(a: string): string {
    return ({ CASH_CLOSE: 'Cierre de caja', CASH_FORCE_CLOSE: 'Cierre por administrador', CASH_LEFTOVER: 'Dinero dejado' } as Record<string, string>)[a] ?? a;
  }
  detail(r: AuditRow): string {
    const p = r.payload ?? {};
    const parts: string[] = [];
    if (p['cashier']) parts.push(`caja de ${p['cashier']}`);
    if (typeof p['difference'] === 'number' && p['difference']) parts.push(`diferencia ${this.fmtMoney(p['difference'] as number)}`);
    if (typeof p['amount'] === 'number') parts.push(this.fmtMoney(p['amount'] as number));
    if (typeof p['leftoverAmount'] === 'number' && p['leftoverAmount']) parts.push(`dejó ${this.fmtMoney(p['leftoverAmount'] as number)}`);
    if (p['note']) parts.push(`“${p['note']}”`);
    return parts.join(' · ') || '—';
  }
}
