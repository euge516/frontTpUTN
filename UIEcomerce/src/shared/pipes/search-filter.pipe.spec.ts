import { SearchFilterPipe } from './search-filter.pipe';

describe('SearchFilterPipe', () => {
  const pipe = new SearchFilterPipe();
  const rows = [
    { Name: 'Café molido', Supplier: { CompanyName: 'Alimentos del Sur' }, stock: 55 },
    { Name: 'Mouse inalámbrico', Supplier: { CompanyName: 'TecnoMayorista' }, stock: 60 },
  ];

  it('sin texto devuelve todo', () => expect(pipe.transform(rows, '  ').length).toBe(2));
  it('ignora mayúsculas y tildes', () => expect(pipe.transform(rows, 'CAFE')).toEqual([rows[0]]));
  it('busca en objetos anidados y números', () => {
    expect(pipe.transform(rows, 'tecno')).toEqual([rows[1]]);
    expect(pipe.transform(rows, '55')).toEqual([rows[0]]);
  });
  it('todas las palabras deben coincidir', () => {
    expect(pipe.transform(rows, 'mouse tecno').length).toBe(1);
    expect(pipe.transform(rows, 'mouse sur').length).toBe(0);
  });
  it('tolera listas nulas', () => expect(pipe.transform(null, 'x')).toEqual([]));
});
