import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, ElementRef, OnDestroy, OnInit, ViewChild, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { loadStripe, Stripe, StripeElements, StripePaymentElement } from '@stripe/stripe-js';
import { environment } from 'environments/environment';
import { ColumnPickerComponent } from 'shared/components/column-picker.component';
import { ExportColumn } from 'shared/services/export.service';
import { createColumnVisibility } from 'shared/utils/column-visibility';
import { unitPrice } from 'shared/utils/pricing';
import { CheckoutApi, IntentResponse } from '@api/checkout.api';
import { CartStore } from 'shared/store/shopping-cart.store';
import { Totals } from 'shared/utils/pricing';
import { OrderSummaryComponent } from '../cart/order-summary.component';
import { mapStripeError } from './stripe-errors';

type Phase = 'loading' | 'ready' | 'blocked';

/**
 * Pantalla de pago (requiere login: ver rutas). Los datos de tarjeta viven solo dentro
 * del iframe de Stripe Elements: este componente y el backend nunca los ven.
 */
@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [CurrencyPipe, RouterLink, FormsModule, OrderSummaryComponent, ColumnPickerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
  <section class="max-w-5xl mx-auto px-4 py-8">
    <h1 class="text-3xl font-bold text-gray-900 mb-6">Finalizar compra</h1>

    @if (phase() === 'blocked') {
      <div role="alert" class="rounded-xl bg-red-50 border border-red-200 p-6 text-red-800">
        <p>{{ error() }}</p>
        <a routerLink="/products/cart" class="inline-block mt-4 font-medium underline">Volver al carrito</a>
      </div>
    } @else {
      <div class="grid gap-8 lg:grid-cols-3">
        <div class="lg:col-span-2 space-y-6">
        <section class="rounded-2xl bg-white p-6 shadow-sm border border-gray-100" aria-label="Productos del pedido">
          <div class="flex flex-wrap items-center justify-between gap-3 mb-3">
            <h2 class="text-lg font-bold text-gray-900">Tu pedido</h2>
            <app-column-picker [columns]="itemColumns" [hidden]="cols.hidden()" (hiddenChange)="cols.hidden.set($event)" />
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-sm" [class]="cols.hiddenClass()">
              <thead class="text-left text-xs uppercase tracking-wider text-gray-500 border-b">
                <tr>
                  <th scope="col" class="py-2 font-semibold">Producto</th>
                  <th scope="col" class="py-2 font-semibold text-center">Cantidad</th>
                  <th scope="col" class="py-2 font-semibold text-right">Precio unitario</th>
                  <th scope="col" class="py-2 font-semibold text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-100">
                @for (item of cart.products(); track item.Id) {
                  <tr>
                    <td class="py-3">
                      <div class="flex items-center gap-3">
                        @if (show('Imagen')) { <img [src]="item.ImageUrl" [alt]="'Foto de ' + item.Name" width="48" height="48" loading="lazy" class="w-12 h-12 rounded-lg object-cover" /> }
                        <span class="font-medium text-gray-900">{{ item.Name }}</span>
                      </div>
                    </td>
                    <td class="py-3 text-center">{{ item.qty }}</td>
                    <td class="py-3 text-right whitespace-nowrap">{{ price(item) | currency: currency }}</td>
                    <td class="py-3 text-right whitespace-nowrap font-semibold">{{ item.subTotal | currency: currency }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <a routerLink="/products/cart" class="inline-block mt-3 text-sm text-indigo-700 hover:underline">Modificar el carrito</a>
        </section>

        @if (summary(); as s) {
          @if (s.points.balance > 0) {
            <div class="rounded-2xl bg-indigo-50 p-6 border border-indigo-100" aria-label="Canje de puntos">
              <h2 class="text-lg font-bold text-gray-900">Tus puntos</h2>
              <p class="text-sm text-indigo-800">Tenés <b>{{ s.points.balance }}</b> puntos · cada uno vale {{ s.points.pointValue | currency: currency }}.
                @if (s.points.maxRedeem === 0) { En esta compra no se pueden canjear (el cobro con tarjeta tiene un mínimo). }</p>
              @if (s.points.maxRedeem > 0) {
                <div class="mt-3 flex flex-wrap items-end gap-2">
                  <label class="text-xs text-gray-600">Puntos a canjear (máx. {{ s.points.maxRedeem }})
                    <input type="number" min="0" [max]="s.points.maxRedeem" step="1" aria-label="Puntos a canjear"
                           class="mt-1 block w-40 rounded-lg border border-gray-300 p-2 text-base text-gray-900"
                           [ngModel]="redeemInput()" (ngModelChange)="setRedeemInput($event, s.points.maxRedeem)" (keydown.enter)="applyPoints()" />
                  </label>
                  <button type="button" class="px-3 py-2 rounded-lg border border-indigo-300 text-indigo-700 text-sm hover:bg-indigo-100" (click)="setRedeemInput(s.points.maxRedeem, s.points.maxRedeem)">Usar todos</button>
                  <button type="button" class="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-40"
                          [disabled]="applying() || paying() || redeemInput() === s.points.redeemed" (click)="applyPoints()">{{ applying() ? 'Aplicando…' : 'Aplicar' }}</button>
                  @if (s.points.redeemed > 0) { <button type="button" class="text-sm text-gray-600 hover:underline" [disabled]="applying() || paying()" (click)="setRedeemInput(0, 0); applyPoints()">Quitar canje</button> }
                </div>
                @if (pointsError()) { <p role="alert" class="mt-2 text-sm text-red-700">{{ pointsError() }}</p> }
              }
            </div>
          }
        }

        <div class="rounded-2xl bg-white p-6 shadow-sm border border-gray-100">
          <h2 class="text-lg font-bold text-gray-900 mb-4">Pago con tarjeta</h2>

          @if (phase() === 'loading') { <p class="text-gray-500">Preparando pago seguro…</p> }

          <!-- Stripe monta acá su formulario (iframe) -->
          <div #paymentEl [class.hidden]="phase() !== 'ready'"></div>

          @if (error() && phase() === 'ready') {
            <p role="alert" class="mt-4 rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-800">{{ error() }}</p>
          }
        </div>
        </div>

        @if (summary(); as s) {
          <app-order-summary [totals]="totals(s)">
            @if (s.points.redeemed > 0) {
              <dl class="mt-4 space-y-1 text-sm">
                <div class="flex justify-between text-indigo-700"><dt>Puntos canjeados ({{ s.points.redeemed }})</dt><dd>-{{ s.points.redeemValue | currency: currency }}</dd></div>
                <div class="flex justify-between text-lg font-bold text-gray-900"><dt>A pagar con tarjeta</dt><dd>{{ s.points.toPay | currency: currency }}</dd></div>
              </dl>
            }
            <button type="button" (click)="pay()" [disabled]="phase() !== 'ready' || paying() || applying()"
                    class="mt-6 w-full py-3 rounded-lg bg-[#605cbf] text-white text-lg font-bold hover:bg-[#4d49a8] disabled:bg-gray-300 disabled:cursor-not-allowed focus:outline-none focus:ring-4 focus:ring-indigo-300">
              {{ paying() ? 'Procesando pago…' : 'Pagar ' + (s.points.toPay | currency: currency) }}
            </button>
            <p class="mt-3 text-xs text-gray-500 text-center">Al pagar recibirás tu código de seguimiento por correo.</p>
          </app-order-summary>
        }
      </div>
    }
  </section>
  `,
})
export default class CheckoutComponent implements OnInit, OnDestroy {
  private readonly api = inject(CheckoutApi);
  readonly cart = inject(CartStore);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  // No estático: el contenedor está dentro de un @else (vista embebida), que recién existe tras el primer render.
  @ViewChild('paymentEl') paymentEl!: ElementRef<HTMLElement>;

  readonly currency = environment.currency;
  readonly price = unitPrice;

  /** Datos del pedido que se pueden ocultar (Producto y Cantidad siempre se ven). */
  readonly itemColumns: ExportColumn[] = [
    { header: 'Imagen', value: () => '' },
    { header: 'Precio unitario', tableIndex: 3, value: () => '' },
    { header: 'Subtotal', tableIndex: 4, value: () => '' },
  ];
  readonly cols = createColumnVisibility(() => this.itemColumns, 'ecommerce-checkout');
  readonly show = (header: string) => !this.cols.hidden().includes(header);
  readonly phase = signal<Phase>('loading');
  readonly paying = signal(false);
  readonly error = signal('');
  readonly summary = signal<IntentResponse | null>(null);
  /** Canje de puntos: valor del campo, estado y error propios (no bloquean el resto del checkout). */
  readonly redeemInput = signal(0);
  readonly applying = signal(false);
  readonly pointsError = signal('');
  private items: { productId: string; quantity: number }[] = [];

  private stripe: Stripe | null = null;
  private elements: StripeElements | null = null;
  private paymentElement: StripePaymentElement | null = null;

  totals = (s: IntentResponse): Totals =>
    ({ subtotal: s.subtotal, tax: s.tax, shipping: s.shipping, total: s.total, missingForFreeShipping: 0 });

  async ngOnInit(): Promise<void> {
    // Regreso desde un medio de pago con redirección (3DS/banco): terminar el pedido.
    const returned = this.route.snapshot.queryParamMap.get('payment_intent');
    if (returned) return this.finalize(returned);

    const items = this.cart.products().map(p => ({ productId: p.Id, quantity: p.qty }));
    if (items.length === 0) { this.router.navigate(['/products/cart']); return; }

    this.items = items;
    this.startIntent(0);
  }

  /** Crea (o recrea) el pago con el canje elegido y monta el formulario de Stripe con el nuevo monto. */
  private startIntent(redeem: number): void {
    this.api.createIntent(this.items, redeem).subscribe({
      next: async intent => {
        try {
          this.paymentElement?.destroy();
          this.paymentElement = null;
          this.stripe ??= await loadStripe(environment.stripeApiKey);
          if (!this.stripe) throw new Error('stripe');
          this.elements = this.stripe.elements({ clientSecret: intent.clientSecret, locale: 'es' });
          this.paymentElement = this.elements.create('payment');
          this.paymentElement.mount(this.paymentEl.nativeElement);
          this.summary.set(intent);
          this.redeemInput.set(intent.points.redeemed);
          this.pointsError.set('');
          this.applying.set(false);
          this.phase.set('ready');
        } catch (err) {
          console.error('[checkout] no se pudo montar Stripe Elements', err);
          this.block('No pudimos cargar el formulario de pago. Recargá la página e intentá de nuevo.');
        }
      },
      // Stock agotado, precio cambiado, sesión vencida, rol sin permiso...: mensaje del servidor.
      error: e => {
        if (this.summary()) {   // falló un reintento por canje: se conserva el pago anterior
          this.pointsError.set(e?.message ?? 'No se pudo aplicar el canje');
          this.applying.set(false);
          this.phase.set('ready');
        } else this.block(e?.message ?? 'No pudimos iniciar el pago.');
      },
    });
  }

  setRedeemInput(v: number | string, max: number): void {
    this.redeemInput.set(Math.min(max, Math.max(0, Math.floor(+v || 0))));
  }

  /** Aplica el canje: el servidor recalcula el cobro y se genera un pago nuevo con ese monto. */
  applyPoints(): void {
    if (this.applying() || this.paying()) return;
    this.applying.set(true);
    this.pointsError.set('');
    this.phase.set('loading');
    this.startIntent(this.redeemInput());
  }

  async pay(): Promise<void> {
    if (this.paying() || !this.stripe || !this.elements) return;   // evita doble clic
    this.paying.set(true);
    this.error.set('');

    const { error, paymentIntent } = await this.stripe.confirmPayment({
      elements: this.elements,
      redirect: 'if_required',
      confirmParams: { return_url: `${window.location.origin}/products/checkout` },
    });

    if (error) {
      // Rechazo: el formulario de Stripe sigue montado con los datos ingresados.
      this.error.set(mapStripeError(error));
      this.paying.set(false);
      return;
    }
    if (paymentIntent?.status === 'succeeded') return this.finalize(paymentIntent.id);

    this.error.set('El pago quedó pendiente. Te avisaremos por correo cuando se acredite.');
    this.paying.set(false);
  }

  /** Pide al servidor que verifique con Stripe y cree la orden (idempotente). */
  private finalize(paymentIntentId: string): void {
    this.paying.set(true);
    this.api.confirm(paymentIntentId).subscribe({
      next: order => {
        this.cart.clearCart(true);
        this.api.resetIdempotencyKey();
        this.router.navigate(['/products/order', order.trackingCode], { state: { order } });
      },
      error: e => {
        this.paying.set(false);
        this.error.set(e?.message ?? 'No pudimos registrar tu pedido.');
        if (this.phase() === 'loading') this.block(this.error());
      },
    });
  }

  private block(message: string): void {
    this.error.set(message);
    this.phase.set('blocked');
  }

  ngOnDestroy(): void {
    this.paymentElement?.destroy();
  }
}
