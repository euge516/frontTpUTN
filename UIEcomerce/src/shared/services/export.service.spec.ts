import { ExportService } from './export.service';

describe('ExportService', () => {
  const svc = new ExportService();
  const cols = [
    { header: 'Nombre', value: (r: any) => r.n },
    { header: 'Nota', value: (r: any) => r.x },
  ];

  let lastBlob!: Blob;

  async function csvOf(rows: any[]): Promise<string> {
    let blob!: Blob;
    spyOn<any>(svc, 'download').and.callFake((b: Blob) => { blob = b; lastBlob = b; });
    svc.toCsv(cols, rows, 'prueba');
    return await blob.text();
  }

  it('usa ; como separador, BOM UTF-8 y CRLF', async () => {
    const text = await csvOf([{ n: 'Café', x: 1 }]);
    const bytes = new Uint8Array(await lastBlob.arrayBuffer());
    expect([...bytes.slice(0, 3)]).toEqual([0xEF, 0xBB, 0xBF]);   // BOM UTF-8
    expect(text.startsWith('Nombre;Nota\r\n')).toBeTrue();
    expect(text).toContain('Café;1');
  });
  it('escapa comillas, separadores y saltos de línea', async () => {
    const text = await csvOf([{ n: 'a;b', x: 'dice "hola"\nchau' }]);
    expect(text).toContain('"a;b";"dice ""hola""\nchau"');
  });
  it('neutraliza fórmulas (inyección CSV) pero no los números negativos', async () => {
    const text = await csvOf([{ n: '=HYPERLINK("x")', x: '-5' }]);
    expect(text).toContain(`"'=HYPERLINK(""x"")";-5`);
  });
  it('date() formatea ISO y tolera vacíos', () => {
    expect(ExportService.date(null)).toBe('');
    expect(ExportService.date('2026-03-15T12:00:00Z')).toContain('2026');
  });
});
