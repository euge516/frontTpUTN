import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { CashCurrent, METHOD_LABEL, PosApi, ZReport } from '@api/pos.api';
import { PrintService } from 'shared/print/print.service';
import { TableExportComponent } from 'shared/components/table-export.component';
import { ExportColumn, ExportService } from 'shared/services/export.service';
import { createColumnVisibility } from 'shared/utils/column-visibility';
import { ColumnPickerComponent } from 'shared/components/column-picker.component';
import { environment } from 'environments/environment';

/** Caja: ventas del turno actual, total por método de pago y cierre con reporte Z. */
@Component({
  selector: 'app-cash',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, TableExportComponent, ColumnPickerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
  <div class="max-w-4xl mx-auto">
    <h1 class="text-xl font-bold text-gray-900">Caja</h1>
    @if (error()) { <p role="alert" class="mt-2 text-red-700 text-sm">{{ error() }}</p> }

    @if (z(); as r) {
      <div class="mt-3 rounded-xl bg-green-50 border border-green-200 p-4" role="status">
        <p class="font-bold text-green-900">Caja cerrada · Reporte Z Nº {{ r.zNumber }}</p>
        <p>Ventas: {{ r.salesCount }} · Total: <b>{{ r.total | currency: currency }}</b></p>
        <button type="button" class="mt-2 px-3 py-1.5 rounded bg-gray-800 text-white" (click)="printZ(r)">🖨 Imprimir reporte Z</button>
      </div>
    }

    @if (cash(); as c) {
      @if (!c.open) {
        <p class="mt-4 text-gray-500">No hay una caja abierta. Se abre sola con la primera venta.</p>
      } @else {
        <p class="text-sm text-gray-500">Turno abierto el {{ c.openedAt | date: 'dd/MM/yyyy HH:mm' }}</p>
        <div class="mt-3 grid gap-3 sm:grid-cols-3">
          <div class="rounded-xl bg-white p-4 shadow-sm"><p class="text-sm text-gray-500">Ventas</p><p class="text-2xl font-bold">{{ c.salesCount }}</p></div>
          <div class="rounded-xl bg-white p-4 shadow-sm sm:col-span-2"><p class="text-sm text-gray-500">Total recaudado</p><p class="text-2xl font-bold text-indigo-700">{{ c.total | currency: currency }}</p></div>
        </div>

        <h2 class="mt-4 font-semibold">Por método de pago</h2>
        <ul class="mt-1 rounded-xl bg-white shadow-sm divide-y">
          @for (m of methods(c); track m[0]) {
            <li class="flex justify-between p-3"><span>{{ label(m[0]) }}</span><span class="font-semibold">{{ m[1] | currency: currency }}</span></li>
          }
        </ul>

        <div class="mt-4 flex flex-wrap items-center justify-between gap-2">
          <h2 class="font-semibold">Ventas del turno</h2>
          <div class="flex items-center gap-2">
          <app-column-picker [columns]="exportColumns" [hidden]="cols.hidden()" (hiddenChange)="cols.hidden.set($event)" />
          <app-table-export [rows]="c.sales" [columns]="cols.visible()" title="Ventas del turno" filename="caja-ventas" />
          </div>
        </div>
        <div class="mt-1 rounded-xl bg-white shadow-sm overflow-x-auto">
          <table class="w-full text-sm" [class]="cols.hiddenClass()">
            <tbody class="divide-y">
              @for (s of c.sales; track s.code) {
                <tr><td class="p-3 font-mono">{{ s.code }}</td><td class="p-3">{{ s.createdAt | date: 'HH:mm' }}</td>
                    <td class="p-3">{{ label(s.method ?? '') }}</td><td class="p-3 text-right">{{ s.total | currency: currency }}</td></tr>
              }
            </tbody>
          </table>
        </div>

        <button type="button" class="mt-5 px-5 py-3 rounded-lg bg-red-600 text-white font-bold hover:bg-red-700 disabled:opacity-50"
                [disabled]="busy()" (click)="close()">{{ busy() ? 'Cerrando…' : 'Cerrar Caja (Reporte Z)' }}</button>
      }
    }
  </div>
  `,
})
export default class CashComponent {
  private readonly api = inject(PosApi);
  private readonly printer = inject(PrintService);
  readonly currency = environment.currency;
  readonly cash = signal<CashCurrent | null>(null);
  readonly z = signal<ZReport | null>(null);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly exportColumns: ExportColumn<CashCurrent['sales'][number]>[] = [
    { header: 'Ticket', tableIndex: 1, value: s => s.code },
    { header: 'Fecha y hora', tableIndex: 2, value: s => new Date(s.createdAt).toLocaleString('es-AR') },
    { header: 'Medio de pago', tableIndex: 3, value: s => (s.method && METHOD_LABEL[s.method]) || s.method },
    { header: 'Total', tableIndex: 4, value: s => s.total },
  ];
  /** Columnas visibles (se recuerdan en el navegador; lo oculto tampoco se exporta). */
  readonly cols = createColumnVisibility(() => this.exportColumns, 'caja-ventas');
  readonly label = (m: string) => METHOD_LABEL[m] ?? m;
  readonly methods = (c: CashCurrent) => Object.entries(c.byMethod);

  constructor() { this.load(); }

  load(): void {
    this.api.cashCurrent().subscribe({ next: c => this.cash.set(c), error: e => this.error.set(e?.message ?? 'No se pudo cargar la caja') });
  }

  close(): void {
    if (!confirm('¿Cerrar la caja? Se genera el reporte Z y el turno queda cerrado.')) return;
    this.busy.set(true);
    this.api.closeCash().subscribe({
      next: r => { this.busy.set(false); this.z.set(r); this.printZ(r); this.load(); },
      error: e => { this.busy.set(false); this.error.set(e?.message ?? 'No se pudo cerrar la caja'); },
    });
  }

  printZ(r: ZReport): void { this.printer.print({ kind: 'z', data: r }); }
}
