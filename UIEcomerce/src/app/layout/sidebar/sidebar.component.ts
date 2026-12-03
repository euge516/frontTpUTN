import { ChangeDetectionStrategy, Component, EventEmitter, Output, computed, inject, input, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { MenuAccessService } from 'shared/services/menu-access.service';
import { toLink } from 'shared/utils/menu-urls';

/**
 * Sidebar reutilizable. Pinta exactamente el menú asignado en BD (GET /menus/me):
 * no tiene ninguna entrada hardcodeada. En mobile es un drawer (se abre/cierra desde el layout).
 */
@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
  <!-- Fondo oscuro (solo mobile, con el drawer abierto) -->
  @if (open()) {
    <div class="fixed inset-0 z-30 bg-black/50 md:hidden" (click)="closed.emit()" aria-hidden="true"></div>
  }

  <aside
    class="fixed inset-y-0 left-0 z-40 w-64 bg-[#1f1f2e] text-gray-100 flex flex-col transform transition-transform duration-200 md:translate-x-0"
    [class.-translate-x-full]="!open()"
    aria-label="Menú principal">
    <div class="h-16 flex items-center justify-between px-5 border-b border-white/10">
      <a routerLink="/" class="text-xl font-bold tracking-wide">🐼 Panda</a>
      <button type="button" class="md:hidden text-2xl leading-none" aria-label="Cerrar menú" (click)="closed.emit()">×</button>
    </div>

    <nav class="flex-1 overflow-y-auto py-3">
      @if (menus().length === 0) {
        <p class="px-5 py-3 text-sm text-gray-400">No tenés menús asignados. Pedile a un administrador que te los habilite.</p>
      }
      <ul>
        @for (m of menus(); track m.Id) {
          <li>
            @if (m.HasSubMenu) {
              <button type="button"
                      class="w-full flex items-center justify-between px-5 py-2.5 text-left hover:bg-white/10 focus:outline-none focus:bg-white/10"
                      [attr.aria-expanded]="isExpanded(m.Id)" (click)="toggle(m.Id)">
                <span>{{ m.Name }}</span>
                <span class="text-xs transition-transform" [class.rotate-180]="isExpanded(m.Id)" aria-hidden="true">▾</span>
              </button>
              @if (isExpanded(m.Id)) {
                <ul class="bg-black/20">
                  @for (s of m.SubMenu; track s.Id) {
                    <li>
                      <a [routerLink]="link(s.Url)" routerLinkActive="bg-white/15 text-white" (click)="closed.emit()"
                         class="block pl-9 pr-5 py-2 text-sm text-gray-300 hover:bg-white/10 hover:text-white">{{ s.Name }}</a>
                    </li>
                  }
                </ul>
              }
            } @else {
              <a [routerLink]="link(m.Url)" routerLinkActive="bg-white/15 text-white"
                 [routerLinkActiveOptions]="{ exact: link(m.Url) === '/' }" (click)="closed.emit()"
                 class="block px-5 py-2.5 hover:bg-white/10 focus:outline-none focus:bg-white/10">{{ m.Name }}</a>
            }
          </li>
        }
      </ul>
    </nav>
  </aside>
  `,
})
export class SidebarComponent {
  /** Drawer abierto (solo relevante en mobile; en ≥ md siempre visible). */
  open = input(false);
  @Output() closed = new EventEmitter<void>();

  private readonly menuAccess = inject(MenuAccessService);
  readonly menus = this.menuAccess.menus;

  private readonly expanded = signal<Set<string>>(new Set());
  readonly isExpanded = (id: string) => this.expanded().has(id);
  readonly toggle = (id: string) => this.expanded.update(s => {
    const next = new Set(s);
    next.has(id) ? next.delete(id) : next.add(id);
    return next;
  });

  readonly link = (url: string) => toLink(url) ?? '/';

  constructor() {
    this.menuAccess.ensureLoaded().subscribe();
  }
}
