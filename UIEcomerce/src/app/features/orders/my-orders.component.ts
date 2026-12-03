import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, effect, inject, signal, untracked } from '@angular/core';
import { ORDER_STATUSES, ORDER_STATUS_LABEL, OnlineOrder, OrdersApi, PointsInfo } from '@api/orders.api';
import { ColumnPickerComponent } from 'shared/components/column-picker.component';
import { ExportColumn } from 'shared/services/export.service';
import { createColumnVisibility } from 'shared/utils/column-visibility';
import { environment } from 'environments/environment';
import { NotificationsService } from 'shared/services/notifications.service';

/** Historial del cliente: pedidos con su estado (en vivo) y saldo de puntos. */
@Component({
  selector: 'app-my-orders',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, ColumnPickerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
  <div class="max-w-3xl mx-auto p-4">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h1 class="text-2xl font-bold text-gray-900">Mis pedidos</h1>
      <app-column-picker [columns]="orderColumns" [hidden]="cols.hidden()" (hiddenChange)="cols.hidden.set($event)" />
    </div>

    @if (points(); as p) {
      <div class="mt-3 rounded-xl bg-indigo-50 border border-indigo-100 p-4 flex items-center justify-between">
        <div><p class="text-sm text-indigo-700">Tus puntos</p><p class="text-3xl font-bold text-indigo-800">{{ p.balance }}</p></div>
        <p class="text-sm text-indigo-700 text-right">Ganás 1 punto cada $10.<br/>Cada punto vale {{ p.pointValue | currency: currency }} al canjearlo en el local.</p>
      </div>
    }
    @if (error()) { <p role="alert" class="mt-2 text-red-700 text-sm">{{ error() }}</p> }

    <ul class="mt-4 space-y-3">
      @for (o of orders(); track o.id) {
        <li class="rounded-xl bg-white p-4 shadow-sm">
          <div class="flex flex-wrap justify-between gap-2">
            <div><p class="font-mono font-bold">{{ o.trackingCode }}</p><p class="text-sm text-gray-500">{{ o.createdAt | date: 'dd/MM/yyyy HH:mm' }}</p></div>
            <div class="text-right"><p class="font-bold text-indigo-700">{{ o.total | currency: currency }}</p>@if (show('Puntos ganados')) { <p class="text-xs text-green-700">+{{ o.pointsEarned }} puntos</p> }</div>
          </div>

          @if (show('Estado del pedido')) {
          <ol class="mt-3 flex items-center gap-1 text-xs" [attr.aria-label]="'Estado: ' + label[o.status]">
            @for (s of statuses; track s; let i = $index) {
              <li class="flex-1 text-center py-1 rounded"
                  [class.bg-indigo-600]="i <= index(o)" [class.text-white]="i <= index(o)"
                  [class.bg-gray-100]="i > index(o)" [class.text-gray-500]="i > index(o)"
                  [attr.aria-current]="i === index(o) ? 'step' : null">{{ label[s] }}</li>
            }
          </ol>
          }

          @if (show('Productos')) {
          <ul class="mt-3 text-sm divide-y">
            @for (i of o.items; track i.productId) {
              <li class="py-1 flex justify-between"><span>{{ i.quantity }} × {{ i.name }}</span><span>{{ i.unitPrice * i.quantity | currency: currency }}</span></li>
            }
          </ul>
          }
        </li>
      } @empty { <li class="text-center text-gray-400 py-10">Todavía no hiciste compras online</li> }
    </ul>
  </div>
  `,
})
export default class MyOrdersComponent {
  private readonly api = inject(OrdersApi);
  private readonly notices = inject(NotificationsService);


  /** Datos que el usuario puede ocultar (se recuerdan en el navegador). */
  readonly orderColumns: ExportColumn[] = [
    { header: 'Estado del pedido', value: () => '' },
    { header: 'Productos', value: () => '' },
    { header: 'Puntos ganados', value: () => '' },
  ];
  readonly cols = createColumnVisibility(() => this.orderColumns, 'ecommerce-mis-pedidos');
  readonly show = (header: string) => !this.cols.hidden().includes(header);

  readonly currency = environment.currency;
  readonly statuses = ORDER_STATUSES;
  readonly label = ORDER_STATUS_LABEL;
  readonly orders = signal<OnlineOrder[]>([]);
  readonly points = signal<PointsInfo | null>(null);
  readonly error = signal('');
  readonly index = (o: OnlineOrder) => ORDER_STATUSES.indexOf(o.status);

  constructor() {
    this.notices.connect();
    effect(() => { this.notices.orderEvents(); untracked(() => this.load()); });
  }

  private load(): void {
    this.api.mine().subscribe({ next: o => this.orders.set(o), error: e => this.error.set(e?.message ?? 'No se pudo cargar tu historial') });
    this.api.points().subscribe({ next: p => this.points.set(p), error: () => undefined });
  }
}
