import { allowedUrls, isUrlAllowed, normalizeUrl, toLink } from './menu-urls';

const menus: any[] = [
  { Id: '1', Name: 'Inicio', Url: '/', HasSubMenu: false, Position: 0, SubMenu: [] },
  { Id: '2', Name: 'ABM', Url: ' ', HasSubMenu: true, Position: 5, SubMenu: [
    { Id: 's1', Name: 'ABM Productos', Url: 'products/ProductActions' },
    { Id: 's2', Name: 'ABM Lotes', Url: 'products/lotactions' },
  ] },
];

describe('menu-urls', () => {
  it('normaliza mayúsculas, barras, query y hash', () => {
    expect(normalizeUrl('/Products/ProductActions/?a=1#x')).toBe('products/productactions');
    expect(normalizeUrl(' ')).toBe('');
    expect(normalizeUrl(null)).toBe('');
  });
  it('arma el set de URLs permitidas sin incluir inicio ni contenedores', () => {
    expect([...allowedUrls(menus)].sort()).toEqual(['products/lotactions', 'products/productactions']);
  });
  it('isUrlAllowed respeta exactamente lo asignado', () => {
    expect(isUrlAllowed('/products/lotactions', menus)).toBeTrue();
    expect(isUrlAllowed('/products/UserActions', menus)).toBeFalse();
    expect(isUrlAllowed('/pos', [])).toBeFalse();
  });
  it('toLink: absoluto, y null para contenedores', () => {
    expect(toLink('products/offer')).toBe('/products/offer');
    expect(toLink('/')).toBe('/');
    expect(toLink(' ')).toBeNull();
    expect(toLink('category')).toBeNull();
  });
});
