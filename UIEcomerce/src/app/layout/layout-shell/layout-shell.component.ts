import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AuthService } from 'shared/services/auth.service';
import { isStaffRole } from 'shared/config/role-routes';
import { HeaderComponent } from '../header/header.component';
import { StaffLayoutComponent } from '../staff-layout/staff-layout.component';

/**
 * Elige el layout según el rol del usuario autenticado:
 *  - EMPLEADO / ADMIN / SUPER_ADMIN → sidebar con su menú asignado
 *  - COMPRADOR / visitante          → layout de e-commerce (navbar + catálogo)
 * Ambos layouts contienen el <router-outlet> de las rutas hijas.
 */
@Component({
  selector: 'app-layout-shell',
  standalone: true,
  imports: [HeaderComponent, StaffLayoutComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (staff) { <app-staff-layout /> } @else { <app-header /> }
  `,
})
export class LayoutShellComponent {
  private readonly auth = inject(AuthService);
  readonly staff = this.auth.isAuthenticated() && isStaffRole(this.auth.role());
}
