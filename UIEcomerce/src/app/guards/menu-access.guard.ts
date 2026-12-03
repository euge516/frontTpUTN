import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { MenuAccessService } from 'shared/services/menu-access.service';
import { isUrlAllowed } from 'shared/utils/menu-urls';

/**
 * Solo deja entrar a rutas que figuran en el menú asignado al usuario en BD.
 * Se combina con authGuard + roleGuard (el backend sigue siendo la autoridad real).
 */
export const menuAccessGuard: CanActivateFn = (_route, state) => {
  const menuAccess = inject(MenuAccessService);
  const router = inject(Router);

  return menuAccess.ensureLoaded().pipe(
    map(menus => isUrlAllowed(state.url, menus) ? true : router.createUrlTree(['/unauthorized'])),
  );
};
