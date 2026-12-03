import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { AuthService } from 'shared/services/auth.service';
import { DecoderTokenService } from 'shared/services/decoder.token.service';
import { MenuAccessService } from 'shared/services/menu-access.service';
import { TaskService } from 'shared/services/task.service';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { TicketPrintHostComponent } from 'shared/print/ticket-print-host.component';
import { NotificationsService } from 'shared/services/notifications.service';

/** Layout del panel interno (EMPLEADO / ADMIN / SUPER_ADMIN): sidebar + barra superior + contenido. */
@Component({
  selector: 'app-staff-layout',
  standalone: true,
  imports: [RouterOutlet, SidebarComponent, TicketPrintHostComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
  <app-sidebar [open]="drawerOpen()" (closed)="drawerOpen.set(false)" />

  <div class="md:ml-64 min-h-screen bg-gray-50 flex flex-col">
    <header class="sticky top-0 z-20 h-16 bg-white shadow-sm flex items-center justify-between px-4">
      <button type="button" class="md:hidden text-2xl px-2" aria-label="Abrir menú" (click)="drawerOpen.set(true)">☰</button>
      <span class="hidden md:block text-sm text-gray-500">Panel interno</span>
      <div class="flex items-center gap-3 text-sm">
        <span class="text-gray-700">Hola <strong>{{ userName }}</strong></span>
        <span class="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-xs font-medium">{{ role }}</span>
        <button type="button" class="px-3 py-1 rounded border border-gray-300 hover:bg-gray-100" (click)="logout()">Salir</button>
      </div>
    </header>
    <main class="flex-1 p-4 md:p-6">
      <router-outlet />
    </main>
  </div>

  <!-- Avisos en tiempo real (pedidos nuevos / cambios de estado) -->
  <div class="fixed top-20 right-4 z-50 space-y-2 w-72" aria-live="polite">
    @for (t of notices.toasts(); track t.id) {
      <div class="rounded-lg bg-gray-900 text-white text-sm p-3 shadow-lg flex justify-between gap-2" role="status">
        <span>🔔 {{ t.text }}</span>
        <button type="button" class="opacity-70 hover:opacity-100" aria-label="Cerrar aviso" (click)="notices.dismiss(t.id)">✕</button>
      </div>
    }
  </div>

  <app-print-host />
  `,
})
export class StaffLayoutComponent {
  private readonly tasks = inject(TaskService);
  private readonly auth = inject(AuthService);
  private readonly menuAccess = inject(MenuAccessService);
  private readonly router = inject(Router);

  readonly notices = inject(NotificationsService);
  readonly drawerOpen = signal(false);

  constructor() { this.notices.connect(); }
  readonly role = this.auth.role() ?? '';
  readonly userName: string = (() => {
    const t = this.tasks.getJwtToken();
    return (t && DecoderTokenService.decodeToken(t)?.UserName) || '';
  })();

  logout(): void {
    this.notices.disconnect();
    this.tasks.doLogoutUser();
    this.menuAccess.clear();
    this.router.navigateByUrl('/auth');
  }
}
