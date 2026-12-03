import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { roleGuard } from './role.guard';
import { menuAccessGuard } from './menu-access.guard';
import { of } from 'rxjs';
import { MenuAccessService } from 'shared/services/menu-access.service';
import { authGuardGuard } from './auth-guard.guard';
import { AuthService } from 'shared/services/auth.service';

function setup(auth: Partial<AuthService>) {
  TestBed.configureTestingModule({
    providers: [provideRouter([]), { provide: AuthService, useValue: auth }],
  });
  return TestBed.inject(Router);
}
const run = (guard: any, data: any = {}, url = '/x') =>
  TestBed.runInInjectionContext(() =>
    guard({ data } as ActivatedRouteSnapshot, { url } as RouterStateSnapshot));

describe('roleGuard', () => {
  it('permite si no se exigen roles', () => {
    setup({ hasAnyRole: () => false });
    expect(run(roleGuard)).toBeTrue();
  });
  it('permite al rol correcto', () => {
    setup({ hasAnyRole: (r: string[]) => r.includes('Empleado') });
    expect(run(roleGuard, { roles: ['Empleado', 'Admin'] })).toBeTrue();
  });
  it('un cliente no entra al POS: redirige a /unauthorized', () => {
    const router = setup({ hasAnyRole: (r: string[]) => r.includes('Usuario') });
    const result = run(roleGuard, { roles: ['Empleado', 'Admin'] }) as UrlTree;
    expect(router.serializeUrl(result)).toBe('/unauthorized');
  });
});

describe('menuAccessGuard', () => {
  const menus: any[] = [
    { Id: '1', Name: 'ABM', Url: ' ', HasSubMenu: true, Position: 5, SubMenu: [{ Id: 's1', Name: 'ABM Productos', Url: 'products/ProductActions' }] },
    { Id: '2', Name: 'Punto de venta', Url: 'pos', HasSubMenu: false, Position: 8, SubMenu: [] },
  ];
  const setupMenus = (list: any[]) => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: MenuAccessService, useValue: { ensureLoaded: () => of(list) } }],
    });
    return TestBed.inject(Router);
  };
  const runAsync = (url: string) => new Promise<any>(resolve =>
    (TestBed.runInInjectionContext(() => menuAccessGuard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot)) as any)
      .subscribe(resolve));

  it('permite una ruta asignada (sin importar mayúsculas ni query)', async () => {
    setupMenus(menus);
    expect(await runAsync('/products/productactions?x=1')).toBeTrue();
    expect(await runAsync('/pos')).toBeTrue();
  });
  it('bloquea una ruta que NO está asignada', async () => {
    const router = setupMenus(menus);
    const r = await runAsync('/products/UserActions');
    expect(router.serializeUrl(r)).toBe('/unauthorized');
  });
  it('sin menús asignados bloquea todo', async () => {
    const router = setupMenus([]);
    expect(router.serializeUrl(await runAsync('/pos'))).toBe('/unauthorized');
  });
});

describe('authGuardGuard', () => {
  it('sin sesión redirige al login con returnUrl', () => {
    const router = setup({ isAuthenticated: () => false });
    const result = run(authGuardGuard, {}, '/products/checkout') as UrlTree;
    expect(router.serializeUrl(result)).toBe('/auth?returnUrl=%2Fproducts%2Fcheckout');
  });
});
