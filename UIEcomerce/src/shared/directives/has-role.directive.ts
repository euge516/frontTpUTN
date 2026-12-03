import { Directive, Input, TemplateRef, ViewContainerRef, inject } from '@angular/core';
import { AuthService } from 'shared/services/auth.service';

/**
 * Renderiza el bloque solo si el usuario autenticado tiene alguno de los roles.
 *   <a *appHasRole="['Empleado','Admin']" routerLink="/pos">Punto de venta</a>
 * Es solo UX: la seguridad real la imponen los guards y el backend.
 */
@Directive({ selector: '[appHasRole]', standalone: true })
export class HasRoleDirective {
  private readonly tpl = inject(TemplateRef<unknown>);
  private readonly vcr = inject(ViewContainerRef);
  private readonly auth = inject(AuthService);

  @Input() set appHasRole(roles: string[]) {
    this.vcr.clear();
    if (this.auth.isAuthenticated() && this.auth.hasAnyRole(roles ?? [])) {
      this.vcr.createEmbeddedView(this.tpl);
    }
  }
}
