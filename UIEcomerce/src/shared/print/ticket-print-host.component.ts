import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, HostListener, computed, inject } from '@angular/core';
import { METHOD_LABEL } from '@api/pos.api';
import { PrintService } from './print.service';

/** Área imprimible (80 mm). Invisible en pantalla; @media print oculta todo lo demás. */
@Component({
  selector: 'app-print-host',
  standalone: true,
  imports: [CurrencyPipe, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
  @if (print.current()) {
    <div id="print-area" aria-hidden="true">
      @if (ticket(); as t) {
        <div class="t-center t-bold t-lg">{{ t.company.name }}</div>
        <div class="t-center">{{ t.company.legalName }}</div>
        <div class="t-center">{{ t.company.taxId }}</div>
        <div class="t-center">{{ t.company.address }}</div>
        <div class="t-center">Tel. {{ t.company.phone }}</div>
        <hr />
        <div>Ticket: <b>{{ t.number }}</b>{{ t.reprint ? ' (REIMPRESIÓN)' : '' }}</div>
        <div>Fecha: {{ t.date | date: 'dd/MM/yyyy HH:mm' }}</div>
        <div>Cajero: {{ t.cashier }}</div>
        <hr />
        @for (i of t.items; track $index) {
          <div class="t-row"><span>{{ i.name }}</span></div>
          <div class="t-row"><span>{{ i.quantity }} x {{ i.unitPrice | currency: t.currency.toUpperCase() }}</span><span>{{ i.subtotal | currency: t.currency.toUpperCase() }}</span></div>
        }
        <hr />
        <div class="t-row"><span>Subtotal</span><span>{{ t.subtotal | currency: t.currency.toUpperCase() }}</span></div>
        @if (t.discount > 0) { <div class="t-row"><span>Descuento</span><span>-{{ t.discount | currency: t.currency.toUpperCase() }}</span></div> }
        <div class="t-row"><span>IVA</span><span>{{ t.tax | currency: t.currency.toUpperCase() }}</span></div>
        <div class="t-row t-bold t-lg"><span>TOTAL</span><span>{{ t.total | currency: t.currency.toUpperCase() }}</span></div>
        @if (t.customer && t.customer.pointsRedeemed > 0) {
          <div class="t-row"><span>Puntos canjeados ({{ t.customer.pointsRedeemed }})</span><span>-{{ t.customer.pointsValue | currency: t.currency.toUpperCase() }}</span></div>
          <div class="t-row t-bold"><span>A PAGAR</span><span>{{ t.toPay | currency: t.currency.toUpperCase() }}</span></div>
        }
        <hr />
        <div>Medio de pago: {{ label(t.paymentMethod) }}</div>
        @if (t.amountReceived) { <div class="t-row"><span>Recibido</span><span>{{ t.amountReceived | currency: t.currency.toUpperCase() }}</span></div> }
        @if (t.change) { <div class="t-row"><span>Vuelto</span><span>{{ t.change | currency: t.currency.toUpperCase() }}</span></div> }
        @if (t.customer; as c) {
          <hr />
          <div>Cliente: {{ c.userName }}</div>
          <div class="t-row"><span>Puntos ganados</span><span>+{{ c.pointsEarned }}</span></div>
          <div class="t-row"><span>Saldo de puntos</span><span>{{ c.balance }}</span></div>
        }
        <hr />
        <div class="t-center">¡Gracias por tu compra!</div>
        <div class="t-center">Conservá este ticket para cambios</div>
      }
      @if (zReport(); as z) {
        <div class="t-center t-bold t-lg">REPORTE Z Nº {{ z.zNumber }}</div>
        <hr />
        <div>Cajero: {{ z.cashier }}</div>
        <div>Apertura: {{ z.openedAt | date: 'dd/MM/yyyy HH:mm' }}</div>
        <div>Cierre: {{ z.closedAt | date: 'dd/MM/yyyy HH:mm' }}</div>
        <hr />
        <div class="t-row"><span>Ventas</span><span>{{ z.salesCount }}</span></div>
        @for (m of entries(z.byMethod); track m[0]) {
          <div class="t-row"><span>{{ label(m[0]) }}</span><span>{{ m[1] | currency: 'ARS' }}</span></div>
        }
        <div class="t-row"><span>Descuentos</span><span>{{ z.discountTotal | currency: 'ARS' }}</span></div>
        <div class="t-row"><span>IVA</span><span>{{ z.taxTotal | currency: 'ARS' }}</span></div>
        <div class="t-row t-bold t-lg"><span>TOTAL</span><span>{{ z.total | currency: 'ARS' }}</span></div>
      }
    </div>
  }
  `,
})
export class TicketPrintHostComponent {
  readonly print = inject(PrintService);
  readonly ticket = computed(() => { const c = this.print.current(); return c?.kind === 'ticket' ? c.data : null; });
  readonly zReport = computed(() => { const c = this.print.current(); return c?.kind === 'z' ? c.data : null; });
  readonly label = (m: string) => METHOD_LABEL[m] ?? m;
  readonly entries = (o: Record<string, number>) => Object.entries(o);

  @HostListener('window:afterprint') onAfterPrint(): void { this.print.clear(); }
}
