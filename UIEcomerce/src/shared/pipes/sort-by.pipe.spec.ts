import { SortByPipe } from './sort-by.pipe';

describe('SortByPipe', () => {
  const pipe = new SortByPipe();

  it('sin orden devuelve la lista tal cual', () => {
    const l = [{ n: 'b' }, { n: 'a' }];
    expect(pipe.transform(l, null)).toBe(l);
  });
  it('ordena texto asc/desc con tildes y sin mutar el original', () => {
    const l = [{ n: 'Zeta' }, { n: 'álamo' }, { n: 'Beta' }];
    expect(pipe.transform(l, { key: 'n', dir: 'asc' }).map(x => x.n)).toEqual(['álamo', 'Beta', 'Zeta']);
    expect(pipe.transform(l, { key: 'n', dir: 'desc' }).map(x => x.n)).toEqual(['Zeta', 'Beta', 'álamo']);
    expect(l.map(x => x.n)).toEqual(['Zeta', 'álamo', 'Beta']);
  });
  it('ordena números aunque lleguen como texto (10 > 9)', () => {
    const l = [{ s: '10' }, { s: '9' }, { s: '100' }];
    expect(pipe.transform(l, { key: 's', dir: 'asc' }).map(x => x.s)).toEqual(['9', '10', '100']);
  });
  it('ordena fechas ISO y deja los vacíos al final en ambos sentidos', () => {
    const l: any[] = [{ d: '2026-03-01T00:00:00Z' }, { d: null }, { d: '2025-01-01T00:00:00Z' }];
    expect(pipe.transform(l, { key: 'd', dir: 'asc' }).map(x => x.d)).toEqual(['2025-01-01T00:00:00Z', '2026-03-01T00:00:00Z', null]);
    expect(pipe.transform(l, { key: 'd', dir: 'desc' }).map(x => x.d)).toEqual(['2026-03-01T00:00:00Z', '2025-01-01T00:00:00Z', null]);
  });
  it('soporta rutas anidadas y accessors', () => {
    const l = [{ s: { n: 'b' }, lots: [1, 2] }, { s: { n: 'a' }, lots: [1] }];
    expect(pipe.transform(l, { key: 's.n', dir: 'asc' }).map(x => x.s.n)).toEqual(['a', 'b']);
    expect(pipe.transform(l, { key: 'count', dir: 'desc' }, { count: x => x.lots.length })[0].lots.length).toBe(2);
  });
});
