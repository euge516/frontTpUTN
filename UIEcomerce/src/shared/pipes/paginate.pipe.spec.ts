import { PaginatePipe } from './paginate.pipe';

describe('PaginatePipe', () => {
  const pipe = new PaginatePipe();
  const items = Array.from({ length: 23 }, (_, i) => i + 1);

  it('devuelve la página pedida', () => {
    expect(pipe.transform(items, 1, 10)).toEqual(items.slice(0, 10));
    expect(pipe.transform(items, 3, 10)).toEqual([21, 22, 23]);
  });
  it('acota páginas fuera de rango a la última / primera', () => {
    expect(pipe.transform(items, 99, 10)).toEqual([21, 22, 23]);
    expect(pipe.transform(items, 0, 10)).toEqual(items.slice(0, 10));
  });
  it('tolera listas vacías o nulas', () => {
    expect(pipe.transform([], 1, 10)).toEqual([]);
    expect(pipe.transform(null, 1, 10)).toEqual([]);
  });
});
