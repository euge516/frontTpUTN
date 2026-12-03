import { ROLES, STAFF_ROLES, homeForRole, isStaffRole } from './role-routes';

describe('role-routes', () => {
  it('el COMPRADOR conserva el layout de e-commerce; el resto usa sidebar', () => {
    expect(isStaffRole(ROLES.BUYER)).toBeFalse();
    expect(isStaffRole(null)).toBeFalse();
    for (const r of STAFF_ROLES) expect(isStaffRole(r)).toBeTrue();
    expect(STAFF_ROLES).toEqual(['EMPLEADO', 'ADMIN', 'SUPER_ADMIN']);
  });
  it('destino tras el login por rol', () => {
    expect(homeForRole('COMPRADOR')).toBe('/');
    expect(homeForRole('EMPLEADO')).toBe('/pos');
    expect(homeForRole('ADMIN')).toBe('/products/products');
    expect(homeForRole('SUPER_ADMIN')).toBe('/products/products');
    expect(homeForRole(null)).toBe('/');
  });
});
