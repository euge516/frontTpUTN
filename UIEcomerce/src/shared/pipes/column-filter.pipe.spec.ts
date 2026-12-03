import { ColumnFilterPipe } from './column-filter.pipe';

describe('ColumnFilterPipe', () => {
  const pipe = new ColumnFilterPipe();
  const rows = [
    { Name: 'Café molido', Supplier: { CompanyName: 'Alimentos del Sur' }, created: '2026-03-15T10:00:00Z', lots: [1, 2] },
    { Name: 'Mouse', Supplier: { CompanyName: 'TecnoMayorista' }, created: '2025-12-01T10:00:00Z', lots: [1] },
  ];

  it('sin filtros (o vacíos) devuelve todo', () => {
    expect(pipe.transform(rows, {})).toBe(rows);
    expect(pipe.transform(rows, { Name: '  ' }).length).toBe(2);
  });
  it('filtra una columna sin importar mayúsculas ni tildes', () => {
    expect(pipe.transform(rows, { Name: 'CAFE' })).toEqual([rows[0]]);
  });
  it('combina columnas con "Y" y soporta rutas anidadas', () => {
    expect(pipe.transform(rows, { 'Supplier.CompanyName': 'tecno', Name: 'mou' })).toEqual([rows[1]]);
    expect(pipe.transform(rows, { 'Supplier.CompanyName': 'tecno', Name: 'cafe' })).toEqual([]);
  });
  it('las fechas se pueden filtrar como se ven (dd/MM/yyyy)', () => {
    expect(pipe.transform(rows, { created: '15/03/2026' })).toEqual([rows[0]]);
    expect(pipe.transform(rows, { created: '2025-12' })).toEqual([rows[1]]);
  });
  it('acepta accessors para columnas calculadas', () => {
    expect(pipe.transform(rows, { lotCount: '2' }, { lotCount: (r: any) => r.lots.length })).toEqual([rows[0]]);
  });
});
