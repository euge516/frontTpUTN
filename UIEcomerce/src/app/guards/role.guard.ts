import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from 'shared/services/auth.service';

/** Exige que el usuario tenga alguno de los roles de `route.data['roles']`. */
export const roleGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const requiredRoles = route.data['roles'] as string[] | undefined;
  if (!requiredRoles || requiredRoles.length === 0) return true;

  return auth.hasAnyRole(requiredRoles) ? true : router.createUrlTree(['/unauthorized']);
};
