import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { DashboardApi, DateFilter, LeftoverRow, OpenCash } from '@api/dashboard.api';
import { ZReport } from '@api/pos.api';
import { environment } from 'environments/environment';
import { PrintService } from 'shared/print/print.service';
import { SideDrawerComponent } from '../ui/side-drawer.component';
import { MoneyPipe } from '../ui/money.pipe';
import { Res, cashDifference, initial, track } from '../dashboard.utils';

type ActionKind = 'close' | 'leave';

/**
 * Detalle de cajas abiertas: lista, cierre con conteo (diferencia + observación + confirmación),
 * dinero dejado para el próximo cajero y su historial. Los botones dependen de `canClose` /
 * `canLeaveMoney` que decide el backend; igualmente el backend vuelve a validar cada acción.
 */
@Component({
  selector: 'app-open-cash-drawer',
  standalone: true,
  imports: [MoneyPipe, DatePipe, SideDrawerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
  <app-side-drawer [open]="open()" title="Cajas abiertas" (closed)="closed.emit()">
    <div class="flex gap-1 border-b mb-4" role="tablist">
      <button type="button" role="tab" [attr.aria-selected]="tab() === 'open'" class="px-3 py-2 text-sm -mb-px border-b-2"
              [class]="tab() === 'open' ? 'border-indigo-600 text-indigo-700 font-semibold' : 'border-transparent text-gray-500'"
              (click)="tab.set('open')">Cajas abiertas</button>
      <button type="button" role="tab" [attr.aria-selected]="tab() === 'leftovers'" class="px-3 py-2 text-sm -mb-px border-b-2"
              [class]="tab() === 'leftovers' ? 'border-indigo-600 text-indigo-700 font-semibold' : 'border-transparent text-gray-500'"
              (click)="tab.set('leftovers')">Dinero dejado</button>
    </div>

    @if (message(); as m) { <p role="status" class="mb-3 rounded bg-green-50 border border-green-200 p-3 text-sm text-green-900">{{ m }}</p> }

    @if (tab() === 'open') {
      @switch (cashes().status) {
        @case ('loading') { <p class="text-gray-500" role="status">Cargando cajas…</p> }
        @case ('forbidden') { <p class="text-gray-500">No tenés permiso para ver las cajas.</p> }
        @case ('error') { <p role="alert" class="text-red-700">{{ cashes().error }} <button type="button" class="underline" (click)="loadCashes()">Reintentar</button></p> }
        @default {
          @if (!cashes().data?.length) { <p class="text-gray-500">No hay cajas abiertas en este momento.</p> }
          <ul class="space-y-3">
            @for (c of cashes().data; track c.id) {
              <li class="rounded-xl bg-white border shadow-sm p-4">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p class="font-semibold text-gray-900">{{ c.cashierName || c.cashier }} <span class="text-xs font-normal text-gray-500">&#64;{{ c.cashier }}</span></p>
                    <p class="text-xs text-gray-500">Caja <span class="font-mono">{{ c.id.slice(-6) }}</span> · abierta {{ c.openedAt | date: 'dd/MM HH:mm' }}</p>
                  </div>
                  <span class="text-xs rounded-full bg-green-100 text-green-800 px-2 py-0.5">{{ c.status }}</span>
                </div>
                <dl class="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                  <div><dt class="text-gray-500">Monto inicial</dt><dd class="font-semibold">{{ c.openingAmount | money }}</dd></div>
                  <div><dt class="text-gray-500">Ventas ({{ c.salesCount }})</dt><dd class="font-semibold">{{ c.salesTotal | money }}</dd></div>
                  <div><dt class="text-gray-500">Efectivo esperado</dt><dd class="font-semibold text-indigo-700">{{ c.expectedCash | money }}</dd></div>
                  <div><dt class="text-gray-500">Ya dejado</dt><dd class="font-semibold">{{ c.leftoverAmount | money }}</dd></div>
                </dl>
                @if (c.canClose || c.canLeaveMoney) {
                  <div class="mt-3 flex flex-wrap gap-2">
                    @if (c.canLeaveMoney) {
                      <button type="button" class="px-3 py-1.5 rounded border border-indigo-600 text-indigo-700 text-sm" (click)="start('leave', c)">Dejar dinero</button>
                    }
                    @if (c.canClose) {
                      <button type="button" class="px-3 py-1.5 rounded bg-red-600 text-white text-sm" (click)="start('close', c)">Cerrar caja</button>
                    }
                  </div>
                } @else {
                  <p class="mt-3 text-xs text-gray-500">Solo lectura: no tenés permiso para operar esta caja.</p>
                }
              </li>
            }
          </ul>
        }
      }
    } @else {
      @switch (leftovers().status) {
        @case ('loading') { <p class="text-gray-500" role="status">Cargando…</p> }
        @case ('forbidden') { <p class="text-gray-500">No tenés permiso para ver este listado.</p> }
        @case ('error') { <p role="alert" class="text-red-700">{{ leftovers().error }} <button type="button" class="underline" (click)="loadLeftovers()">Reintentar</button></p> }
        @default {
          <p class="text-xs text-gray-500 mb-2">Período: {{ filter().from }} a {{ filter().to }}</p>
          @if (!leftovers().data?.length) { <p class="text-gray-500">No hay dinero dejado en el período.</p> }
          <div class="rounded-xl bg-white border overflow-x-auto">
            <table class="w-full text-sm">
              <thead class="text-left text-gray-500"><tr><th class="p-2">Fecha</th><th class="p-2">Cajero</th><th class="p-2 text-right">Monto</th><th class="p-2">Estado</th><th class="p-2">Observación</th></tr></thead>
              <tbody class="divide-y">
                @for (l of leftovers().data; track l.id) {
                  <tr>
                    <td class="p-2 whitespace-nowrap">{{ l.createdAt | date: 'dd/MM HH:mm' }}</td>
                    <td class="p-2">{{ l.cashier }}</td>
                    <td class="p-2 text-right font-semibold">{{ l.amount | money }}</td>
                    <td class="p-2">{{ l.taken ? 'Tomado' : l.discarded ? 'Descartado' : l.sessionClosed ? 'Disponible' : 'Caja abierta' }}</td>
                    <td class="p-2 text-gray-600">{{ l.note || '—' }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      }
    }

    <!-- Diálogo de acción (cerrar / dejar dinero) -->
    @if (action(); as a) {
      <div class="fixed inset-0 z-[60] flex items-center justify-center p-4">
        <div class="absolute inset-0 bg-black/60" aria-hidden="true"></div>
        <form class="relative w-full max-w-md rounded-xl bg-white p-5 shadow-xl" role="dialog" aria-modal="true"
              [attr.aria-label]="a.kind === 'close' ? 'Cerrar caja' : 'Dejar dinero'" (submit)="$event.preventDefault(); submit()">
          <h3 class="text-lg font-bold">{{ a.kind === 'close' ? 'Cerrar caja de ' : 'Dejar dinero · ' }}{{ a.cash.cashierName || a.cash.cashier }}</h3>
          <p class="mt-1 text-sm text-gray-600">Efectivo esperado: <b>{{ a.cash.expectedCash | money }}</b></p>

          @if (step() === 'form') {
            <label class="mt-3 block text-sm font-medium" for="amt">{{ a.kind === 'close' ? 'Monto final contado' : 'Monto a dejar' }}</label>
            <input id="amt" type="text" inputmode="decimal" autocomplete="off" class="mt-1 w-full rounded border p-2" [value]="amount()" (input)="amount.set($any($event.target).value)" />

            @if (a.kind === 'close') {
              @if (diff() !== null) {
                <p class="mt-2 text-sm" [class]="diff() === 0 ? 'text-green-700' : 'text-red-700'" role="status">
                  Diferencia: <b>{{ diff() | money }}</b> {{ diff() === 0 ? '(caja cuadrada)' : diff()! > 0 ? '(sobrante)' : '(faltante)' }}
                </p>
              }
              <label class="mt-3 block text-sm font-medium" for="lft">Dejar para el próximo cajero (opcional)</label>
              <input id="lft" type="text" inputmode="decimal" autocomplete="off" class="mt-1 w-full rounded border p-2" [value]="leftover()" (input)="leftover.set($any($event.target).value)" />
            }
            <label class="mt-3 block text-sm font-medium" for="note">Observación{{ a.kind === 'close' && diff() ? ' (obligatoria: hay diferencia)' : '' }}</label>
            <textarea id="note" rows="2" maxlength="250" class="mt-1 w-full rounded border p-2" [value]="note()" (input)="note.set($any($event.target).value)"></textarea>
          } @else {
            <div class="mt-3 rounded bg-amber-50 border border-amber-200 p-3 text-sm text-amber-900" role="alert">
              @if (a.kind === 'close') {
                Vas a <b>cerrar</b> la caja de {{ a.cash.cashierName || a.cash.cashier }} con
                <b>{{ amountNum() | money }}</b> contados@if (diff() !== 0) { (diferencia de <b>{{ diff() | money }}</b>) }@if (leftoverNum()) { y dejando <b>{{ leftoverNum() | money }}</b> para el próximo cajero }.
                Esta acción no se puede deshacer.
              } @else {
                Vas a dejar <b>{{ amountNum() | money }}</b> para el próximo cajero.
              }
            </div>
          }

          @if (error()) { <p role="alert" class="mt-3 text-sm text-red-700">{{ error() }}</p> }

          <div class="mt-4 flex justify-end gap-2">
            <button type="button" class="px-3 py-2 rounded border" [disabled]="busy()" (click)="step() === 'confirm' ? step.set('form') : cancel()">{{ step() === 'confirm' ? 'Volver' : 'Cancelar' }}</button>
            <button type="submit" class="px-4 py-2 rounded text-white disabled:opacity-50" [class]="a.kind === 'close' && step() === 'confirm' ? 'bg-red-600' : 'bg-indigo-600'" [disabled]="busy()">
              {{ busy() ? 'Guardando…' : step() === 'form' ? 'Continuar' : a.kind === 'close' ? 'Confirmar cierre' : 'Confirmar' }}
            </button>
          </div>
        </form>
      </div>
    }
  </app-side-drawer>
  `,
})
export class OpenCashDrawerComponent {
  private readonly api = inject(DashboardApi);
  private readonly printer = inject(PrintService);

  open = input(false);
  /** Pestaña con la que se abre el drawer. */
  startTab = input<'open' | 'leftovers'>('open');
  filter = input.required<DateFilter>();
  closed = output<void>();
  /** Algo cambió (cierre / dinero dejado): el dashboard debe refrescar sus tarjetas. */
  changed = output<void>();

  readonly currency = environment.currency;
  readonly tab = signal<'open' | 'leftovers'>('open');
  readonly cashes = signal<Res<OpenCash[]>>(initial());
  readonly leftovers = signal<Res<LeftoverRow[]>>(initial());
  readonly message = signal('');

  readonly action = signal<{ kind: ActionKind; cash: OpenCash } | null>(null);
  readonly step = signal<'form' | 'confirm'>('form');
  readonly amount = signal('');
  readonly leftover = signal('');
  readonly note = signal('');
  readonly busy = signal(false);
  readonly error = signal('');

  private static parse(v: string): number | null {
    const t = v.trim().replace(',', '.');
    if (t === '') return null;
    const n = Number(t);
    return Number.isFinite(n) ? n : NaN;
  }
  readonly amountNum = computed(() => OpenCashDrawerComponent.parse(this.amount()));
  readonly leftoverNum = computed(() => OpenCashDrawerComponent.parse(this.leftover()));
  /** Diferencia en vivo (contado − esperado); null mientras no hay un monto válido. */
  readonly diff = computed(() => {
    const a = this.action(), n = this.amountNum();
    return a?.kind === 'close' && n !== null && !Number.isNaN(n) ? cashDifference(n, a.cash.expectedCash) : null;
  });

  constructor() {
    // untracked: cargar lee/escribe señales propias y no debe re-disparar el efecto.
    effect(() => {
      if (!this.open()) return;
      untracked(() => { this.message.set(''); this.tab.set(this.startTab()); this.loadCashes(); });
    }, { allowSignalWrites: true });
    effect(() => {
      if (this.open() && this.tab() === 'leftovers') untracked(() => this.loadLeftovers());
    }, { allowSignalWrites: true });
  }

  loadCashes(): void { track(this.cashes, this.api.openCashes()); }
  loadLeftovers(): void { track(this.leftovers, this.api.leftovers(this.filter())); }

  start(kind: ActionKind, cash: OpenCash): void {
    this.amount.set(''); this.leftover.set(''); this.note.set(''); this.error.set(''); this.step.set('form');
    this.action.set({ kind, cash });
  }
  cancel(): void { this.action.set(null); }

  submit(): void {
    const a = this.action();
    if (!a || this.busy()) return;
    const amount = this.amountNum();
    const leftover = this.leftoverNum();
    const note = this.note().trim();

    if (this.step() === 'form') {
      if (amount === null || Number.isNaN(amount) || amount < (a.kind === 'close' ? 0 : 0.01)) return this.error.set('Ingresá un monto válido.');
      if (a.kind === 'leave' && amount > a.cash.expectedCash) return this.error.set('No podés dejar más que el efectivo esperado en la caja.');
      if (a.kind === 'close') {
        if (Number.isNaN(leftover) || (leftover ?? 0) < 0) return this.error.set('El dinero a dejar es inválido.');
        if ((leftover ?? 0) > amount) return this.error.set('No podés dejar más dinero del que contaste.');
        if (this.diff() !== 0 && !note) return this.error.set('Hay diferencia de caja: explicala en la observación.');
      }
      this.error.set('');
      return this.step.set('confirm');
    }

    this.busy.set(true);
    if (a.kind === 'close') {
      this.api.closeCash(a.cash.id, { closingAmount: amount!, note: note || undefined, leftoverAmount: leftover || undefined }).subscribe({
        next: z => this.done(`Caja de ${a.cash.cashier} cerrada · Reporte Z Nº ${z.zNumber}.`, z),
        error: e => this.fail(e),
      });
    } else {
      this.api.leaveMoney(a.cash.id, { amount: amount!, note: note || undefined }).subscribe({
        next: () => this.done(`Dinero dejado registrado para el próximo cajero.`),
        error: e => this.fail(e),
      });
    }
  }

  private done(msg: string, z?: ZReport): void {
    this.busy.set(false); this.action.set(null); this.message.set(msg);
    if (z) this.printer.print({ kind: 'z', data: z });
    this.loadCashes(); if (this.tab() === 'leftovers') this.loadLeftovers();
    this.changed.emit();
  }
  /** 409 (ya cerrada / cerrada mientras vendías): refresca la lista para reflejar la realidad. */
  private fail(e: any): void {
    this.busy.set(false); this.error.set(e?.message ?? 'No se pudo completar la acción');
    if (e?.status === 409) { this.step.set('form'); this.loadCashes(); this.changed.emit(); }
  }
}
