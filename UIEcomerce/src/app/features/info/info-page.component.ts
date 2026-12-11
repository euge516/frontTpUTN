import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

interface Page { title: string; lead: string; blocks: { icon: string; title: string; text: string }[]; }

const PAGES: Record<string, Page> = {
  offer: {
    title: 'Ofertas',
    lead: 'Todavía no hay promociones activas. Cuando las haya, las vas a ver acá.',
    blocks: [],
  },
  benefit: {
    title: 'Beneficios',
    lead: 'Lo que ganás comprando en Panda.',
    blocks: [
      { icon: '🔒', title: 'Pago seguro', text: 'Pagás con Stripe: los datos de tu tarjeta nunca pasan por nuestros servidores.' },
      { icon: '🧭', title: 'Precio claro', text: 'Subtotal, impuestos y envío siempre a la vista. Sin costos sorpresa.' },
      { icon: '📦', title: 'Seguimiento', text: 'Cada pedido tiene un código para saber en qué estado está.' },
      { icon: '⭐', title: 'Puntos', text: 'Sumás 1 punto cada $10 de compra online.' },
    ],
  },
  brand: {
    title: 'Nuestra Marca',
    lead: 'Panda es una tienda simple: elegís, pagás seguro y seguís tu pedido.',
    blocks: [
      { icon: '🐼', title: 'Quiénes somos', text: 'Un equipo chico que cree que comprar tiene que ser claro y sin vueltas.' },
      { icon: '🤝', title: 'Compromiso', text: 'Te acompañamos desde que elegís hasta que llega tu pedido.' },
    ],
  },
  contact: {
    title: 'Contacto',
    lead: 'Escribinos y te respondemos.',
    blocks: [
      { icon: '✉️', title: 'Email', text: 'contacto@tienda.com' },
      { icon: '📞', title: 'Teléfono', text: '(+549) xxx xxx xxxx' },
    ],
  },
};

/** Páginas informativas del menú principal (Oferta, Beneficios, Nuestra Marca, Contacto). */
@Component({
  selector: 'app-info-page',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
  <section class="max-w-5xl mx-auto px-4 py-12">
    <h1 class="text-3xl font-bold text-gray-900">{{ page().title }}</h1>
    <p class="mt-2 text-gray-600">{{ page().lead }}</p>
    <div class="mt-8 grid gap-6 sm:grid-cols-2">
      @for (b of page().blocks; track b.title) {
        <article class="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <div class="text-3xl" aria-hidden="true">{{ b.icon }}</div>
          <h2 class="mt-3 text-lg font-semibold text-gray-900">{{ b.title }}</h2>
          <p class="mt-1 text-gray-600">{{ b.text }}</p>
        </article>
      }
    </div>
    <a routerLink="/products/products" class="inline-block mt-8 px-6 py-3 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700">Ver productos</a>
  </section>`,
})
export default class InfoPageComponent {
  private readonly route = inject(ActivatedRoute);
  readonly page = computed(() => PAGES[this.route.snapshot.data['page']] ?? PAGES['offer']);
}
