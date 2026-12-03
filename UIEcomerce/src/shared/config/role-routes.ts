/**
 * Único lugar donde el frontend decide qué interfaz corresponde a cada rol.
 * Los códigos son los del backend (tabla Roles.Name, ver back-end/src/config/roles.ts).
 */
export const ROLES = {
  BUYER: 'COMPRADOR',      // e-commerce: solo compra
  POS: 'EMPLEADO',         // vendedor / punto de venta
  ADMIN: 'ADMIN',
  SUPER_ADMIN: 'SUPER_ADMIN',
} as const;

/** Roles con layout de sidebar (panel interno). El COMPRADOR conserva el layout de e-commerce. */
export const STAFF_ROLES: string[] = [ROLES.POS, ROLES.ADMIN, ROLES.SUPER_ADMIN];
export const ADMIN_ROLES: string[] = [ROLES.ADMIN, ROLES.SUPER_ADMIN];
/** Roles que pueden operar el punto de venta. */
export const POS_ROLES: string[] = STAFF_ROLES;
/** Roles que pueden comprar online (admins para pruebas). */
export const CLIENT_ROLES: string[] = [ROLES.BUYER, ROLES.ADMIN, ROLES.SUPER_ADMIN];

export const isStaffRole = (role: string | null | undefined): boolean =>
  !!role && STAFF_ROLES.includes(role);

/** Destino tras iniciar sesión: Empleado → POS, admins → catálogo/ABM en sidebar, comprador → landing. */
export function homeForRole(role: string | null | undefined): string {
  if (role === ROLES.POS) return '/pos';
  if (role === ROLES.ADMIN || role === ROLES.SUPER_ADMIN) return '/products/products';
  return '/';
}
