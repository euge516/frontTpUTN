import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CurrencyPipe } from '@angular/common';
import { ProductsService } from '@api/products.service';
import { unitPrice } from 'shared/utils/pricing';
import { environment } from 'environments/environment';
import { ColumnPickerComponent } from 'shared/components/column-picker.component';
import { ExportColumn } from 'shared/services/export.service';
import { createColumnVisibility } from 'shared/utils/column-visibility';

/**
 * Landing con la fórmula de Klarić: ATENCIÓN → EMOCIÓN → MEMORIA.
 * Una sola idea por pantalla, jerarquía tipográfica clara, un único CTA repetido al final.
 */
@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [RouterLink, CurrencyPipe, ColumnPickerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
  <!-- 1 · ATENCIÓN: mensaje único y directo, sin ruido -->
  <section class="bg-gradient-to-br from-[#1f1f2e] to-[#3b3880] text-white" aria-labelledby="hero-title">
    <div class="max-w-6xl mx-auto px-6 py-20 md:py-28 grid md:grid-cols-2 gap-10 items-center">
      <div>
        <p class="uppercase tracking-widest text-sm text-indigo-200 mb-4">Panda · compra simple</p>
        <h1 id="hero-title" class="text-4xl md:text-6xl font-extrabold leading-tight">
          Lo que necesitás,<br /><span class="text-indigo-300">sin vueltas.</span>
        </h1>
        <p class="mt-6 text-lg md:text-xl text-indigo-100 max-w-md">
          Elegí, pagá seguro y seguí tu pedido con un código. Precio final claro desde el primer clic.
        </p>
        <a routerLink="/products/products"
           class="inline-block mt-8 px-8 py-4 rounded-xl bg-white text-[#1f1f2e] font-bold text-lg shadow-lg hover:scale-105 focus:outline-none focus:ring-4 focus:ring-indigo-300 transition">
          Explorá los productos
        </a>
      </div>
      <div class="flex justify-center">
        <img src="assets/img/images.png" alt="Panda, tu tienda de confianza" width="320" height="320"
             class="w-56 h-56 md:w-80 md:h-80 rounded-full object-cover ring-8 ring-white/10 shadow-2xl" />
      </div>
    </div>
  </section>

  <!-- 2 · EMOCIÓN: historia breve + motivadores (seguridad, control, libertad, pertenencia) -->
  <section class="bg-white" aria-labelledby="story-title">
    <div class="max-w-4xl mx-auto px-6 py-16 md:py-20 text-center">
      <h2 id="story-title" class="text-3xl md:text-4xl font-bold text-gray-900">Volver a casa y que todo esté en su lugar</h2>
      <p class="mt-6 text-lg md:text-xl text-gray-600 leading-relaxed">
        Es martes, llegás cansado y te acordás de que falta algo importante en casa.
        No querés perder la tarde comparando ni sorprenderte con costos escondidos.
        En Panda abrís, elegís y listo: sabés cuánto pagás antes de pagar, y tu pedido llega con un
        código para que siempre sepas dónde está. <strong class="text-gray-900">Vos tenés el control.</strong>
      </p>
    </div>

    <div class="max-w-6xl mx-auto px-6 flex justify-end">
      <app-column-picker [columns]="sections" [hidden]="cols.hidden()" (hiddenChange)="cols.hidden.set($event)" />
    </div>
    @if (show('Beneficios')) {
    <div class="max-w-6xl mx-auto px-6 pb-16 md:pb-20 grid gap-6 md:grid-cols-3">
      @for (b of benefits; track b.title) {
        <article class="rounded-2xl border border-gray-100 bg-gray-50 p-8 text-center shadow-sm">
          <div class="text-4xl mb-4" aria-hidden="true">{{ b.icon }}</div>
          <h3 class="text-xl font-semibold text-gray-900">{{ b.title }}</h3>
          <p class="mt-3 text-gray-600">{{ b.text }}</p>
        </article>
      }
    </div>
    }
  </section>

  <!-- prueba social / catálogo destacado: refuerza deseo antes del CTA -->
  @if (featured().length && show('Productos destacados')) {
    <section class="bg-gray-50" aria-labelledby="featured-title">
      <div class="max-w-6xl mx-auto px-6 py-16">
        <h2 id="featured-title" class="text-2xl md:text-3xl font-bold text-gray-900 text-center">Lo que más se está llevando la gente</h2>
        <ul class="mt-10 grid gap-6 grid-cols-2 md:grid-cols-4">
          @for (p of featured(); track p.Id) {
            <li>
              <a [routerLink]="['/products/products', p.Id]" class="block rounded-xl bg-white p-4 shadow-sm hover:shadow-lg transition">
                <img [src]="p.ImageUrl" [alt]="'Foto de ' + p.Name" loading="lazy" width="300" height="200"
                     class="w-full h-32 md:h-40 object-cover rounded-lg" />
                <h3 class="mt-3 font-semibold text-gray-900 truncate">{{ p.Name }}</h3>
                <p class="text-indigo-700 font-bold">{{ price(p) | currency: currency }}</p>
              </a>
            </li>
          }
        </ul>
      </div>
    </section>
  }

  <!-- 3 · MEMORIA: mensaje corto y repetible + acción -->
  <section class="bg-[#605cbf] text-white text-center" aria-labelledby="cta-title">
    <div class="max-w-3xl mx-auto px-6 py-16 md:py-20">
      <h2 id="cta-title" class="text-3xl md:text-5xl font-extrabold">Panda: encontrá lo que necesitás.</h2>
      <p class="mt-4 text-lg text-indigo-100">Elegí hoy y recibí tu código de seguimiento en segundos.</p>
      <a routerLink="/products/products"
         class="inline-block mt-8 px-10 py-4 rounded-xl bg-white text-[#3b3880] font-bold text-lg shadow-lg hover:scale-105 focus:outline-none focus:ring-4 focus:ring-white/60 transition">
        Encontrá lo que necesitás
      </a>
    </div>
  </section>
  `,
})
export class LandingComponent {
  private readonly productsSvc = inject(ProductsService);
  readonly currency = environment.currency;
  readonly price = unitPrice;

  /** Secciones que el usuario puede ocultar (se recuerdan en el navegador). */
  readonly sections: ExportColumn[] = [
    { header: 'Beneficios', value: () => '' },
    { header: 'Productos destacados', value: () => '' },
  ];
  readonly cols = createColumnVisibility(() => this.sections, 'ecommerce-landing');
  readonly show = (header: string) => !this.cols.hidden().includes(header);

  readonly featured = () => this.productsSvc.products().filter(p => p.ImageUrl).slice(0, 4);

  readonly benefits = [
    { icon: '🔒', title: 'Seguridad', text: 'Pagás con Stripe: tus datos de tarjeta nunca pasan por nuestros servidores.' },
    { icon: '🧭', title: 'Control', text: 'Subtotal, impuestos y envío siempre a la vista. Cero costos sorpresa.' },
    { icon: '🤝', title: 'Pertenencia', text: 'Un equipo que te escribe, te agradece y te acompaña hasta que llega tu pedido.' },
  ];
}
