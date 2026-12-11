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

/** Destino tras iniciar sesión: el personal interno aterriza en el Dashboard; el comprador, en la landing. */
export function homeForRole(role: string | null | undefined): string {
  return isStaffRole(role) ? '/dashboard' : '/';
}
