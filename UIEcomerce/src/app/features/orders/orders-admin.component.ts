import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ORDER_STATUSES, ORDER_STATUS_LABEL, OnlineOrder, OrderStatus, OrdersApi } from '@api/orders.api';
import { TableExportComponent } from 'shared/components/table-export.component';
import { ExportColumn, ExportService } from 'shared/services/export.service';
import { createColumnVisibility } from 'shared/utils/column-visibility';
import { ColumnPickerComponent } from 'shared/components/column-picker.component';
import { environment } from 'environments/environment';
import { NotificationsService } from 'shared/services/notifications.service';

const STATUS_STYLE: Record<OrderStatus, string> = {
  PENDIENTE: 'bg-amber-100 text-amber-800',
  EN_PREPARACION: 'bg-blue-100 text-blue-800',
  EN_CAMINO: 'bg-purple-100 text-purple-800',
  FINALIZADO: 'bg-green-100 text-green-800',
};

/**
 * Backoffice de pedidos online. Lista: cliente, total, Nº de seguimiento y dos acciones
 * (ver detalle / cambiar estado). Se refresca sola con los avisos en tiempo real.
 */
@Component({
  selector: 'app-orders-admin',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, FormsModule, TableExportComponent, ColumnPickerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
  <div class="max-w-6xl mx-auto">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="text-2xl font-bold text-gray-900">Pedidos online</h1>
        <p class="text-sm text-gray-500">{{ orders().length }} pedido(s)</p>
      </div>
      <div class="flex flex-wrap items-center gap-3">
      <app-column-picker [columns]="exportColumns" [hidden]="cols.hidden()" (hiddenChange)="cols.hidden.set($event)" />
      <app-table-export [rows]="orders()" [columns]="cols.visible()" title="Pedidos online" filename="pedidos-online" />
      <label class="text-sm text-gray-600">Estado
        <select class="ml-2 rounded-lg border border-gray-300 bg-white px-3 py-2" [ngModel]="filter()" (ngModelChange)="filter.set($event); load()">
          <option value="">Todos</option>
          @for (s of statuses; track s) { <option [value]="s">{{ label[s] }}</option> }
        </select>
      </label>
      </div>
    </div>
    @if (error()) { <p role="alert" class="mt-3 rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700">{{ error() }}</p> }

    <div class="mt-4 rounded-xl bg-white shadow-sm border border-gray-100 overflow-x-auto">
      <table class="w-full text-sm" [class]="cols.hiddenClass()">
        <thead class="bg-gray-50 text-gray-600 text-left">
          <tr>
            <th class="px-4 py-3 font-semibold">Cliente</th>
            <th class="px-4 py-3 font-semibold text-right">Total</th>
            <th class="px-4 py-3 font-semibold">Nº de seguimiento</th>
            <th class="px-4 py-3 font-semibold">Estado</th>
            <th class="px-4 py-3 font-semibold text-center">Acciones</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-gray-100">
          @for (o of orders(); track o.id) {
            <tr class="hover:bg-gray-50">
              <td class="px-4 py-3 font-medium text-gray-900">{{ o.customer }}</td>
              <td class="px-4 py-3 text-right font-semibold">{{ o.total | currency: currency }}</td>
              <td class="px-4 py-3 font-mono">{{ o.trackingCode }}</td>
              <td class="px-4 py-3"><span class="px-2 py-1 rounded-full text-xs font-medium" [class]="style[o.status]">{{ label[o.status] }}</span></td>
              <td class="px-4 py-3">
                <div class="flex justify-center gap-2">
                  <button type="button" class="w-9 h-9 rounded-lg border border-gray-200 hover:bg-indigo-50 hover:border-indigo-300"
                          title="Ver detalle de la venta" [attr.aria-label]="'Ver detalle del pedido ' + o.trackingCode" (click)="detail.set(o)">👁</button>
                  <button type="button" class="w-9 h-9 rounded-lg border border-gray-200 hover:bg-indigo-50 hover:border-indigo-300"
                          title="Cambiar estado" [attr.aria-label]="'Cambiar estado del pedido ' + o.trackingCode" (click)="openStatus(o)">🔄</button>
                </div>
              </td>
            </tr>
          } @empty { <tr><td colspan="5" class="px-4 py-12 text-center text-gray-400">No hay pedidos</td></tr> }
        </tbody>
      </table>
    </div>
  </div>

  <!-- Detalle -->
  @if (detail(); as o) {
    <div class="fixed inset-0 z-40 bg-black/50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Detalle del pedido" (click)="detail.set(null)" (keydown.escape)="detail.set(null)">
      <div class="bg-white rounded-2xl w-full max-w-lg p-6 max-h-[90vh] overflow-auto" (click)="$event.stopPropagation()">
        <div class="flex justify-between items-start">
          <div>
            <h2 class="text-lg font-bold">Pedido <span class="font-mono">{{ o.trackingCode }}</span></h2>
            <p class="text-sm text-gray-500">{{ o.customer }} · {{ o.createdAt | date: 'dd/MM/yyyy HH:mm' }}</p>
            @if (o.email) { <p class="text-sm text-gray-500">{{ o.email }}</p> }
          </div>
          <button type="button" class="text-gray-400 hover:text-gray-700 text-xl" aria-label="Cerrar" (click)="detail.set(null)">✕</button>
        </div>
        <ul class="mt-4 divide-y text-sm">
          @for (i of o.items; track i.productId) {
            <li class="py-2 flex items-center gap-3">
              @if (i.imageUrl) { <img [src]="i.imageUrl" [alt]="i.name" class="w-12 h-12 rounded object-cover" /> }
              <span class="flex-1">{{ i.quantity }} × {{ i.name }}</span>
              <span class="font-medium">{{ i.unitPrice * i.quantity | currency: currency }}</span>
            </li>
          }
        </ul>
        <p class="mt-3 flex justify-between text-lg font-bold border-t pt-3"><span>Total</span><span>{{ o.total | currency: currency }}</span></p>
        <p class="mt-2 text-sm">Estado: <span class="px-2 py-0.5 rounded-full text-xs font-medium" [class]="style[o.status]">{{ label[o.status] }}</span></p>
      </div>
    </div>
  }

  <!-- Cambiar estado -->
  @if (editing(); as o) {
    <div class="fixed inset-0 z-40 bg-black/50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Cambiar estado" (click)="editing.set(null)">
      <div class="bg-white rounded-2xl w-full max-w-sm p-6" (click)="$event.stopPropagation()">
        <h2 class="text-lg font-bold">Cambiar estado</h2>
        <p class="text-sm text-gray-500">Pedido <span class="font-mono">{{ o.trackingCode }}</span> · actual: {{ label[o.status] }}</p>
        <div class="mt-4 grid gap-2" role="radiogroup">
          @for (s of statuses; track s) {
            <button type="button" role="radio" [attr.aria-checked]="selected() === s"
                    class="text-left px-4 py-3 rounded-lg border transition"
                    [class.border-indigo-600]="selected() === s" [class.bg-indigo-50]="selected() === s"
                    [class.border-gray-200]="selected() !== s" (click)="selected.set(s)">{{ label[s] }}</button>
          }
        </div>
        <div class="mt-5 flex justify-end gap-2">
          <button type="button" class="px-4 py-2 rounded-lg border" (click)="editing.set(null)">Cancelar</button>
          <button type="button" class="px-4 py-2 rounded-lg bg-indigo-600 text-white font-semibold disabled:opacity-50"
                  [disabled]="selected() === o.status || saving()" (click)="save(o)">{{ saving() ? 'Guardando…' : 'Guardar' }}</button>
        </div>
      </div>
    </div>
  }
  `,
})
export default class OrdersAdminComponent {
  private readonly api = inject(OrdersApi);
  private readonly notices = inject(NotificationsService);

  readonly currency = environment.currency;
  readonly statuses = ORDER_STATUSES;
  readonly label = ORDER_STATUS_LABEL;
  readonly style = STATUS_STYLE;
  readonly orders = signal<OnlineOrder[]>([]);
  readonly filter = signal<OrderStatus | ''>('');
  readonly detail = signal<OnlineOrder | null>(null);
  readonly editing = signal<OnlineOrder | null>(null);
  readonly selected = signal<OrderStatus>('PENDIENTE');
  readonly saving = signal(false);
  readonly error = signal('');
  readonly exportColumns: ExportColumn<OnlineOrder>[] = [
    { header: 'Cliente', tableIndex: 1, value: o => o.customer },
    { header: 'Nº de seguimiento', tableIndex: 3, value: o => o.trackingCode },
    { header: 'Estado', tableIndex: 4, value: o => ORDER_STATUS_LABEL[o.status] },
    { header: 'Fecha', value: o => ExportService.date(o.createdAt) },
    { header: 'Productos', value: o => o.items.map(i => `${i.quantity} x ${i.name}`).join(', ') },
    { header: 'Total', tableIndex: 2, value: o => o.total },
  ];
  /** Columnas visibles (se recuerdan en el navegador; lo oculto tampoco se exporta). */
  readonly cols = createColumnVisibility(() => this.exportColumns, 'pedidos-online');
  readonly count = computed(() => this.orders().length);

  constructor() {
    effect(() => { this.notices.orderEvents(); untracked(() => this.load()); });
  }

  load(): void {
    this.api.all(this.filter() || undefined).subscribe({
      next: o => this.orders.set(o),
      error: e => this.error.set(e?.message ?? 'No se pudieron cargar los pedidos'),
    });
  }

  openStatus(o: OnlineOrder): void { this.selected.set(o.status); this.editing.set(o); this.error.set(''); }

  save(o: OnlineOrder): void {
    this.saving.set(true);
    this.api.setStatus(o.id, this.selected()).subscribe({
      next: () => { this.saving.set(false); this.editing.set(null); this.load(); },
      error: e => { this.saving.set(false); this.editing.set(null); this.error.set(e?.message ?? 'No se pudo cambiar el estado'); this.load(); },
    });
  }
}
