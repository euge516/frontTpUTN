import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CashCurrent, PosApi, PosCustomer, PosPaymentMethod, PosProduct, TicketData } from '@api/pos.api';
import { environment } from 'environments/environment';
import { ColumnPickerComponent } from 'shared/components/column-picker.component';
import { ExportColumn } from 'shared/services/export.service';
import { createColumnVisibility } from 'shared/utils/column-visibility';
import { PrintService } from 'shared/print/print.service';
import { computeTotals } from 'shared/utils/pricing';

interface TicketLine { product: PosProduct; qty: number; }

/** "Inicia Venta": búsqueda (código de barras / nombre), tabla de venta y panel de cobro. */
@Component({
  selector: 'app-pos',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, FormsModule, RouterLink, ColumnPickerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
  <div class="flex flex-col gap-4">
    <!-- Estado de la caja -->
    <section class="rounded-xl border p-4 flex flex-wrap items-center justify-between gap-3"
             [class.bg-green-50]="cash()?.open" [class.border-green-200]="cash()?.open"
             [class.bg-amber-50]="cash() && !cash()!.open" [class.border-amber-200]="cash() && !cash()!.open" aria-label="Estado de la caja">
      @if (cash(); as c) {
        @if (c.open) {
          <div>
            <p class="font-bold text-gray-900">Caja abierta</p>
            <p class="text-sm text-gray-600">Desde {{ c.openedAt | date: 'dd/MM/yyyy HH:mm' }} · Monto inicial de la caja: {{ c.openingAmount ?? 0 | currency: currency }}</p>
          </div>
          <div class="flex flex-wrap gap-2">
            <a routerLink="/pos/prices" class="px-3 py-2 rounded-lg bg-slate-600 text-white text-sm hover:bg-slate-700">🔎 Consulta de Precios</a>
            <a routerLink="/pos/cash" class="px-3 py-2 rounded-lg bg-slate-600 text-white text-sm hover:bg-slate-700">🕘 Ventas de la Caja Actual</a>
            <a routerLink="/pos/cash" class="px-3 py-2 rounded-lg bg-slate-700 text-white text-sm hover:bg-slate-800">⎋ Cerrar Caja</a>
          </div>
        } @else {
          <div>
            <p class="font-bold text-gray-900">Caja cerrada</p>
            <p class="text-sm text-gray-600">Indicá el monto inicial para empezar a vender.</p>
          </div>
          <form class="flex items-end gap-2" (submit)="$event.preventDefault(); openCash()">
            <label class="text-sm">Monto inicial
              <input type="number" min="0" name="opening" class="block w-32 rounded border p-2" [ngModel]="opening()" (ngModelChange)="opening.set(+$event || 0)" /></label>
            <button type="submit" class="px-4 py-2 rounded-lg bg-green-700 text-white font-semibold">Abrir caja</button>
          </form>
        }
      } @else { <p class="text-gray-500">Cargando caja…</p> }
    </section>

    <fieldset [disabled]="!canOperate()" class="min-w-0 border-0 p-0 m-0 transition-opacity" [class.opacity-40]="!canOperate()" [class.pointer-events-none]="!canOperate()" [attr.aria-disabled]="!canOperate()">
    <div class="grid gap-4 lg:grid-cols-3">
      <!-- Izquierda: búsqueda + carrito -->
      <section class="lg:col-span-2 flex flex-col gap-3" aria-label="Venta">
        <div class="relative rounded-xl bg-white p-4 shadow-sm">
          <input type="search" [ngModel]="query()" (ngModelChange)="onQuery($event)" (keydown.enter)="onEnter()"
                 placeholder="Buscar por código, barras o nombre (Enter para buscar)" aria-label="Buscar producto" autofocus
                 class="w-full rounded-lg border border-gray-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          <p class="mt-2 text-xs text-gray-500">Enter / Escanear: agrega directo el producto con código o código de barras a la grilla.</p>
          @if (results().length && query().trim()) {
            <ul class="absolute z-10 left-4 right-4 mt-1 max-h-72 overflow-auto rounded-lg bg-white shadow-lg border divide-y">
              @for (p of results(); track p.id) {
                <li>
                  <button type="button" class="w-full flex items-center justify-between gap-3 px-4 py-2 text-left hover:bg-indigo-50 disabled:opacity-50"
                          [disabled]="p.stock === 0" (click)="add(p)">
                    <span class="min-w-0"><span class="block truncate font-medium">{{ p.name }}</span>
                      <span class="text-xs text-gray-500">{{ p.code }} · {{ p.stock === 0 ? 'Agotado' : 'Stock ' + p.stock }}</span></span>
                    <span class="font-bold text-indigo-700">{{ p.price | currency: currency }}</span>
                  </button>
                </li>
              }
            </ul>
          }
        </div>

        <div class="rounded-xl bg-white p-4 shadow-sm">
          <div class="flex items-center justify-between">
            <h2 class="text-lg font-bold">Carrito</h2>
            <div class="flex items-center gap-2">
            <app-column-picker [columns]="cartColumns" [hidden]="cols.hidden()" (hiddenChange)="cols.hidden.set($event)" />
            <button type="button" class="px-3 py-1.5 rounded-lg bg-red-100 text-red-700 text-sm hover:bg-red-200 disabled:opacity-40"
                    [disabled]="!lines().length" (click)="clearCart()">🗑 Eliminar venta</button>
            </div>
          </div>
          <div class="mt-3 overflow-x-auto">
            <table class="w-full text-sm" [class]="cols.hiddenClass()">
              <thead class="text-gray-500 text-left text-xs uppercase">
                <tr><th class="py-2">Producto</th><th class="py-2 text-center">Cantidad</th><th class="py-2 text-right">Precio</th><th class="py-2 text-right">Subtotal</th><th class="py-2 text-right">Acciones</th></tr>
              </thead>
              <tbody class="divide-y">
                @for (l of lines(); track l.product.id) {
                  <tr>
                    <td class="py-2 font-medium">{{ l.product.name }}<div class="text-xs text-gray-500">{{ l.product.code }}</div></td>
                    <td class="py-2">
                      <div class="flex items-center justify-center gap-1">
                        <button type="button" class="w-7 h-7 border rounded" aria-label="Quitar una unidad" (click)="change(l, -1)">−</button>
                        <span class="w-8 text-center">{{ l.qty }}</span>
                        <button type="button" class="w-7 h-7 border rounded" aria-label="Agregar una unidad" (click)="change(l, 1)">+</button>
                      </div>
                    </td>
                    <td class="py-2 text-right">{{ l.product.price | currency: currency }}</td>
                    <td class="py-2 text-right font-semibold">{{ l.product.price * l.qty | currency: currency }}</td>
                    <td class="py-2 text-right"><button type="button" class="text-red-600 hover:underline" (click)="remove(l)">Quitar</button></td>
                  </tr>
                } @empty { <tr><td colspan="5" class="py-10 text-center text-gray-400">No hay productos en el carrito</td></tr> }
              </tbody>
            </table>
          </div>
        </div>
        @if (error()) { <p role="alert" class="text-sm text-red-700">{{ error() }}</p> }
      </section>

      <!-- Derecha: resumen y cobro -->
      <aside class="flex flex-col gap-4 self-start" aria-label="Resumen y cobro">
        <div class="rounded-xl bg-white p-4 shadow-sm">
          <h2 class="text-lg font-bold">Resumen de Venta</h2>
          <dl class="mt-2 text-sm space-y-1">
            <div class="flex justify-between"><dt>Subtotal</dt><dd>{{ totals().subtotal | currency: currency }}</dd></div>
            <div class="flex justify-between items-center"><dt>Descuento
              <input type="number" min="0" max="50" class="ml-1 w-14 rounded border px-1 py-0.5 text-right" aria-label="Porcentaje de descuento"
                     [ngModel]="discount()" (ngModelChange)="discount.set(+$event || 0)" /> %</dt>
              <dd class="text-red-700">-{{ totals().discount | currency: currency }}</dd></div>
            <div class="flex justify-between"><dt>IVA</dt><dd>{{ totals().tax | currency: currency }}</dd></div>
            <div class="flex justify-between text-2xl font-bold border-t pt-2"><dt>Total</dt><dd>{{ totals().total | currency: currency }}</dd></div>
            @if (redeemValue() > 0) {
              <div class="flex justify-between text-indigo-700"><dt>Puntos canjeados ({{ redeemEffective() }})</dt><dd>-{{ redeemValue() | currency: currency }}</dd></div>
              <div class="flex justify-between text-xl font-bold"><dt>A pagar</dt><dd>{{ toPay() | currency: currency }}</dd></div>
            }
          </dl>
        </div>

        <div class="rounded-xl bg-white p-4 shadow-sm flex flex-col gap-3">
          <h2 class="text-lg font-bold">Cobro</h2>

          @if (done(); as t) {
            <div class="rounded-lg bg-green-50 border border-green-200 p-4 text-green-900" role="status">
              <p class="font-bold">Venta registrada · {{ t.number }}</p>
              <p>Total: {{ t.total | currency: currency }}@if (t.customer && t.customer.pointsRedeemed > 0) { · pagado {{ t.toPay | currency: currency }} + {{ t.customer.pointsRedeemed }} puntos }</p>
              @if (t.customer; as c) { <p class="text-sm">Cliente {{ c.userName }}: +{{ c.pointsEarned }} puntos · saldo {{ c.balance }}</p> }
              @if (t.change) { <p class="text-2xl font-bold">Vuelto: {{ t.change | currency: currency }}</p> }
              <div class="mt-3 flex gap-2">
                <button type="button" class="px-3 py-1.5 rounded bg-gray-800 text-white" (click)="printAgain(t)">🖨 Imprimir ticket</button>
                <button type="button" class="px-3 py-1.5 rounded bg-green-700 text-white" (click)="done.set(null)">Nueva venta</button>
              </div>
            </div>
          } @else {
            <!-- Cliente por usuario: acumula y canjea puntos -->
            <div class="rounded-lg border border-indigo-100 bg-indigo-50/50 p-3">
              @if (customer(); as c) {
                <div class="flex items-start justify-between gap-2">
                  <div class="text-sm">
                    <p class="font-semibold text-gray-900">{{ c.fullName || c.userName }} <span class="font-normal text-gray-500">({{ c.userName }})</span></p>
                    <p class="text-indigo-700">{{ c.balance }} puntos · valen {{ c.balance * c.pointValue | currency: currency }}</p>
                  </div>
                  <button type="button" class="text-xs text-gray-500 hover:underline" (click)="clearCustomer()">Quitar</button>
                </div>
                @if (maxRedeem() > 0) {
                  <label class="mt-2 block text-xs text-gray-600">Canjear puntos (máx. {{ maxRedeem() }})
                    <span class="mt-1 flex gap-2">
                      <input type="number" min="0" [max]="maxRedeem()" step="1" class="w-full rounded border border-gray-300 p-2 text-base text-gray-900" aria-label="Puntos a canjear"
                             [ngModel]="redeem()" (ngModelChange)="setRedeem($event)" />
                      <button type="button" class="shrink-0 px-3 rounded border border-indigo-300 text-indigo-700 text-sm hover:bg-indigo-100" (click)="setRedeem(maxRedeem())">Usar todos</button>
                    </span>
                  </label>
                } @else { <p class="mt-2 text-xs text-gray-500">Sin puntos para canjear. Esta compra le suma puntos.</p> }
              } @else {
                <label class="block text-xs text-gray-600">Cliente (usuario) — opcional, para sumar o canjear puntos
                  <span class="mt-1 flex gap-2">
                    <input type="text" class="w-full rounded border border-gray-300 p-2 text-base text-gray-900" aria-label="Usuario del cliente" autocomplete="off"
                           [ngModel]="customerQuery()" (ngModelChange)="customerQuery.set($event)" (keydown.enter)="findCustomer()" />
                    <button type="button" class="shrink-0 px-3 rounded bg-indigo-600 text-white text-sm hover:bg-indigo-700 disabled:opacity-40"
                            [disabled]="!customerQuery().trim() || customerBusy()" (click)="findCustomer()">Buscar</button>
                  </span>
                </label>
                @if (customerError()) { <p role="alert" class="mt-1 text-xs text-red-700">{{ customerError() }}</p> }
              }
            </div>

            <label class="flex items-center gap-2 text-sm text-gray-600">
              <input type="checkbox" [ngModel]="otherMethod()" (ngModelChange)="toggleOther($event)" /> Otra forma de pago
            </label>

            @if (otherMethod()) {
              <div class="grid grid-cols-2 gap-2" role="group" aria-label="Método de pago">
                @for (m of methods; track m.value) {
                  <button type="button" class="py-2 rounded-lg border text-sm"
                          [class.bg-indigo-600]="method() === m.value" [class.text-white]="method() === m.value"
                          [attr.aria-pressed]="method() === m.value" (click)="method.set(m.value)">{{ m.label }}</button>
                }
              </div>
            } @else {
              <p class="text-xs text-gray-500">Pago directo en <b>efectivo</b>. Se cobra el total con el botón <b>Cobrar</b>.</p>
            }

            @if (method() === 'CASH') {
              <div class="grid grid-cols-2 gap-2">
                <label class="text-xs text-gray-500">Monto recibido (efectivo)
                  <input type="number" min="0" class="mt-1 w-full rounded border border-gray-300 p-2 text-base text-gray-900"
                         [ngModel]="received()" (ngModelChange)="received.set(+$event || 0)" (keydown.enter)="charge()" /></label>
                <label class="text-xs text-gray-500">Vuelto a devolver
                  <input type="text" readonly class="mt-1 w-full rounded border border-gray-200 bg-gray-50 p-2 text-base font-semibold text-gray-900"
                         [value]="(changeDue() | currency: currency)" /></label>
              </div>
            }

            <label class="flex items-center gap-2 text-sm text-gray-600">
              <input type="checkbox" [ngModel]="printTicket()" (ngModelChange)="printTicket.set($event)" /> Imprimir ticket de venta
            </label>

            <button type="button" (click)="charge()" [disabled]="!lines().length || busy() || !canOperate()"
                    class="w-full py-3 rounded-lg bg-teal-600 text-white text-lg font-bold hover:bg-teal-700 disabled:bg-teal-200">
              {{ busy() ? 'Cobrando…' : '✓ Cobrar ' + (toPay() | currency: currency) }}
            </button>
            @if (cash() && !cash()!.open) { <p class="text-xs text-amber-700">Abrí la caja para poder cobrar.</p> }
          }
        </div>
      </aside>
    </div>
    </fieldset>
  </div>
  `,
})
export default class PosComponent {
  private readonly api = inject(PosApi);
  private readonly printer = inject(PrintService);

  readonly currency = environment.currency;
  readonly methods: { value: PosPaymentMethod; label: string }[] = [
    { value: 'CASH', label: 'Efectivo' }, { value: 'CARD_POS', label: 'Tarjeta' }, { value: 'TRANSFER', label: 'Transfer.' },
  ];

  readonly query = signal('');
  readonly results = signal<PosProduct[]>([]);
  readonly lines = signal<TicketLine[]>([]);
  readonly method = signal<PosPaymentMethod>('CASH');
  readonly received = signal(0);
  readonly discount = signal(0);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly done = signal<TicketData | null>(null);
  readonly cash = signal<CashCurrent | null>(null);
  readonly opening = signal(0);
  readonly otherMethod = signal(false);
  readonly printTicket = signal(true);
  /** Sin caja abierta no se puede operar nada (buscar, cargar, cobrar). */
  readonly canOperate = computed(() => this.cash()?.open === true);
  /** Columnas del carrito (el selector las oculta; no se exporta, es una venta en curso). */
  readonly cartColumns: ExportColumn[] = [
    { header: 'Producto', tableIndex: 1, value: () => '' },
    { header: 'Cantidad', tableIndex: 2, value: () => '' },
    { header: 'Precio', tableIndex: 3, value: () => '' },
    { header: 'Subtotal', tableIndex: 4, value: () => '' },
  ];
  readonly cols = createColumnVisibility(() => this.cartColumns, 'pos-carrito');
  // Cliente y puntos (1 punto = pointValue pesos)
  readonly customerQuery = signal('');
  readonly customer = signal<PosCustomer | null>(null);
  readonly customerBusy = signal(false);
  readonly customerError = signal('');
  readonly redeem = signal(0);
  /** Tope: saldo del cliente y el total de la venta. */
  readonly maxRedeem = computed(() => {
    const c = this.customer();
    return c ? Math.max(0, Math.min(c.balance, Math.floor(this.totals().total / c.pointValue))) : 0;
  });
  readonly redeemEffective = computed(() => Math.min(this.redeem(), this.maxRedeem()));
  readonly redeemValue = computed(() => Math.round(this.redeemEffective() * (this.customer()?.pointValue ?? 1) * 100) / 100);
  /** Lo que se cobra en el medio de pago: total menos puntos canjeados. */
  readonly toPay = computed(() => Math.max(0, Math.round((this.totals().total - this.redeemValue()) * 100) / 100));
  readonly changeDue = computed(() => Math.max(0, this.received() - this.toPay()));

  readonly totals = computed(() => computeTotals(
    this.lines().map(l => ({ unitPrice: l.product.price, qty: l.qty })),
    environment.pricing, false, this.discount()));

  constructor() { this.loadCash(); }

  private loadCash(): void {
    this.api.cashCurrent().subscribe({ next: c => this.cash.set(c), error: e => this.error.set(e?.message ?? 'No se pudo cargar la caja') });
  }

  openCash(): void {
    this.api.openCash(this.opening()).subscribe({ next: c => this.cash.set(c), error: e => this.error.set(e?.message ?? 'No se pudo abrir la caja') });
  }

  findCustomer(): void {
    const u = this.customerQuery().trim();
    if (!u || this.customerBusy()) return;
    this.customerBusy.set(true); this.customerError.set('');
    this.api.customer(u).subscribe({
      next: c => { this.customer.set(c); this.redeem.set(0); this.customerBusy.set(false); },
      error: e => { this.customerError.set(e?.message ?? 'No se pudo buscar el cliente'); this.customerBusy.set(false); },
    });
  }

  clearCustomer(): void { this.customer.set(null); this.customerQuery.set(''); this.redeem.set(0); this.customerError.set(''); }

  setRedeem(v: number | string): void { this.redeem.set(Math.min(this.maxRedeem(), Math.max(0, Math.floor(+v || 0)))); }

  toggleOther(on: boolean): void { this.otherMethod.set(on); if (!on) this.method.set('CASH'); }

  clearCart(): void {
    if (this.lines().length && confirm('¿Eliminar toda la venta en curso?')) { this.lines.set([]); this.discount.set(0); this.received.set(0); this.clearCustomer(); }
  }

  private timer?: ReturnType<typeof setTimeout>;

  onQuery(v: string): void {
    this.query.set(v);
    clearTimeout(this.timer);
    if (!v.trim()) { this.results.set([]); return; }
    this.timer = setTimeout(() => this.search(v), 250);
  }

  private search(v: string, thenAddExact = false): void {
    this.api.searchProducts(v.trim()).subscribe({
      next: list => {
        this.results.set(list);
        const exact = list.find(p => p.code.toLowerCase() === v.trim().toLowerCase());
        if (thenAddExact && (exact || list.length === 1)) this.add((exact ?? list[0]));
      },
      error: e => this.error.set(e?.message ?? 'No se pudo buscar'),
    });
  }

  /** Enter: típico de un lector de código de barras → agrega el producto exacto. */
  onEnter(): void { if (!this.canOperate()) return; clearTimeout(this.timer); if (this.query().trim()) this.search(this.query(), true); }

  add(p: PosProduct): void {
    if (!this.canOperate()) return;
    this.error.set('');
    if (p.stock === 0) { this.error.set(`"${p.name}" está agotado`); return; }
    const cur = this.lines().find(l => l.product.id === p.id);
    if (cur) this.change(cur, 1);
    else this.lines.update(ls => [...ls, { product: p, qty: 1 }]);
    this.query.set(''); this.results.set([]);
  }

  change(line: TicketLine, delta: number): void {
    this.error.set('');
    const qty = line.qty + delta;
    if (qty > line.product.stock) { this.error.set(`Solo hay ${line.product.stock} unidades de ${line.product.name}`); return; }
    this.lines.update(ls => qty <= 0 ? ls.filter(l => l !== line) : ls.map(l => l === line ? { ...l, qty } : l));
  }

  remove(line: TicketLine): void { this.lines.update(ls => ls.filter(l => l !== line)); }

  charge(): void {
    if (this.busy() || !this.lines().length || !this.canOperate()) return;
    this.busy.set(true);
    this.error.set('');
    const items = this.lines().map(l => ({ productId: l.product.id, quantity: l.qty }));
    const customer = this.customer();
    this.api.sell(items, this.method(), this.method() === 'CASH' ? this.received() : undefined, this.discount(),
      customer ? { userName: customer.userName, redeemPoints: this.redeemEffective() } : undefined).subscribe({
      next: t => {
        this.done.set(t);
        this.lines.set([]); this.received.set(0); this.discount.set(0); this.busy.set(false); this.clearCustomer();
        this.otherMethod.set(false); this.method.set('CASH');
        this.loadCash();
        if (this.printTicket()) this.printer.print({ kind: 'ticket', data: t });   // imprime al terminar la venta
      },
      error: e => { this.error.set(e?.message ?? 'No se pudo registrar la venta'); this.busy.set(false); },
    });
  }

  printAgain(t: TicketData): void { this.printer.print({ kind: 'ticket', data: t }); }
}
