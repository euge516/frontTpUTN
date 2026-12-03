export interface MenuNode {
  Id: string;
  Name: string;
  Url: string;
  Position: number;
  Description?: string;
  HasSubMenu: boolean;
  SubMenu: { Id: string; Name: string; Url: string; Description?: string }[];
}

/** 'products/ProductActions?x=1' | '/products/productactions/' → 'products/productactions' */
export const normalizeUrl = (url: string | null | undefined): string =>
  (url ?? '').split('?')[0].split('#')[0].trim().replace(/^\/+|\/+$/g, '').toLowerCase();

/** URLs navegables permitidas: las de cada menú sin submenús y las de cada submenú asignado. */
export function allowedUrls(menus: MenuNode[]): Set<string> {
  const urls = new Set<string>();
  for (const m of menus) {
    if (!m.HasSubMenu) urls.add(normalizeUrl(m.Url));
    for (const s of m.SubMenu ?? []) urls.add(normalizeUrl(s.Url));
  }
  urls.delete('');   // '/' (inicio) y menús contenedores no habilitan rutas protegidas
  return urls;
}

export const isUrlAllowed = (url: string, menus: MenuNode[]): boolean =>
  allowedUrls(menus).has(normalizeUrl(url));

/** Link absoluto para routerLink: 'products/offer' → '/products/offer'; '' o ' ' → null (menú contenedor). */
export function toLink(url: string | null | undefined): string | null {
  const clean = (url ?? '').trim();
  if (!clean || clean === 'category') return null;
  return '/' + clean.replace(/^\/+/, '');
}
