import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { METHOD_LABEL, PosApi, TicketSummary } from '@api/pos.api';
import { PrintService } from 'shared/print/print.service';
import { TableExportComponent } from 'shared/components/table-export.component';
import { ExportColumn, ExportService } from 'shared/services/export.service';
import { createColumnVisibility } from 'shared/utils/column-visibility';
import { ColumnPickerComponent } from 'shared/components/column-picker.component';
import { environment } from 'environments/environment';

/** Reimprimir Ticket: tickets recientes con botón de reimpresión. */
@Component({
  selector: 'app-tickets',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, TableExportComponent, ColumnPickerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
  <div class="max-w-4xl mx-auto">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h1 class="text-xl font-bold text-gray-900">Reimprimir Ticket</h1>
      <div class="flex items-center gap-2">
      <app-column-picker [columns]="exportColumns" [hidden]="cols.hidden()" (hiddenChange)="cols.hidden.set($event)" />
      <app-table-export [rows]="tickets()" [columns]="cols.visible()" title="Tickets recientes" filename="tickets" />
      </div>
    </div>
    @if (error()) { <p role="alert" class="mt-2 text-red-700 text-sm">{{ error() }}</p> }
    <div class="mt-3 rounded-xl bg-white shadow-sm overflow-x-auto">
      <table class="w-full text-sm" [class]="cols.hiddenClass()">
        <thead class="bg-gray-100 text-gray-600 text-left">
          <tr><th class="p-3">Ticket</th><th class="p-3">Fecha</th><th class="p-3">Cajero</th><th class="p-3">Pago</th><th class="p-3 text-right">Total</th><th class="p-3"></th></tr>
        </thead>
        <tbody class="divide-y">
          @for (t of tickets(); track t.number) {
            <tr>
              <td class="p-3 font-mono">{{ t.number }}</td>
              <td class="p-3">{{ t.createdAt | date: 'dd/MM/yyyy HH:mm' }}</td>
              <td class="p-3">{{ t.cashier }}</td>
              <td class="p-3">{{ label(t.method) }}</td>
              <td class="p-3 text-right font-semibold">{{ t.total | currency: currency }}</td>
              <td class="p-3 text-right">
                <button type="button" class="px-3 py-1 rounded bg-gray-800 text-white disabled:opacity-50"
                        [disabled]="busy() === t.number" (click)="reprint(t)">🖨 Reimprimir</button>
              </td>
            </tr>
          } @empty { <tr><td colspan="6" class="p-8 text-center text-gray-400">Todavía no hay tickets</td></tr> }
        </tbody>
      </table>
    </div>
  </div>
  `,
})
export default class TicketsComponent {
  private readonly api = inject(PosApi);
  private readonly printer = inject(PrintService);
  readonly currency = environment.currency;
  readonly tickets = signal<TicketSummary[]>([]);
  readonly busy = signal('');
  readonly error = signal('');
  readonly exportColumns: ExportColumn<TicketSummary>[] = [
    { header: 'Ticket', tableIndex: 1, value: t => t.number },
    { header: 'Fecha', tableIndex: 2, value: t => ExportService.date(t.createdAt) },
    { header: 'Cajero', tableIndex: 3, value: t => t.cashier },
    { header: 'Pago', tableIndex: 4, value: t => (t.method && METHOD_LABEL[t.method]) || t.method },
    { header: 'Total', tableIndex: 5, value: t => t.total },
  ];
  /** Columnas visibles (se recuerdan en el navegador; lo oculto tampoco se exporta). */
  readonly cols = createColumnVisibility(() => this.exportColumns, 'tickets');
  readonly label = (m: string | null) => (m && METHOD_LABEL[m]) || m || '—';

  constructor() {
    this.api.tickets().subscribe({ next: t => this.tickets.set(t), error: e => this.error.set(e?.message ?? 'No se pudieron cargar los tickets') });
  }

  reprint(t: TicketSummary): void {
    this.busy.set(t.number);
    this.api.ticket(t.number).subscribe({
      next: data => { this.busy.set(''); this.printer.print({ kind: 'ticket', data }); },
      error: e => { this.busy.set(''); this.error.set(e?.message ?? 'No se pudo reimprimir'); },
    });
  }
}
