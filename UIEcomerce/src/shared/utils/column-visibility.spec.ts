import { TestBed } from '@angular/core/testing';
import { createColumnVisibility, loadHidden } from './column-visibility';

describe('createColumnVisibility', () => {
  const columns = [
    { header: 'Nombre', tableIndex: 2, value: (r: any) => r.n },
    { header: 'Email', tableIndex: 3, value: (r: any) => r.e },
    { header: 'Teléfono', tableIndex: 4, value: (r: any) => r.t },
  ];

  it('por defecto todas son visibles y no hay clases de ocultamiento', () => {
    TestBed.runInInjectionContext(() => {
      const v = createColumnVisibility(() => columns);
      expect(v.visible().length).toBe(3);
      expect(v.hiddenClass()).toBe('');
    });
  });
  it('lo oculto sale de la exportación y marca la tabla con su posición', () => {
    TestBed.runInInjectionContext(() => {
      const v = createColumnVisibility(() => columns);
      v.hidden.set(['Email', 'Teléfono']);
      expect(v.visible().map(c => c.header)).toEqual(['Nombre']);
      expect(v.hiddenClass()).toBe('hc3 hc4');
    });
  });
});

describe('persistencia de columnas', () => {
  const cols = [
    { header: 'A', tableIndex: 1, value: (r: any) => r.a },
    { header: 'B', tableIndex: 2, value: (r: any) => r.b },
  ];
  const KEY = 'panda.table-columns.test';
  beforeEach(() => localStorage.removeItem(KEY));
  afterEach(() => localStorage.removeItem(KEY));

  it('loadHidden devuelve lo guardado y descarta columnas inexistentes', () => {
    localStorage.setItem(KEY, JSON.stringify(['B', 'Fantasma']));
    expect(loadHidden('test', ['A', 'B'])).toEqual(['B']);
  });
  it('loadHidden ignora JSON corrupto y evita ocultar todas las columnas', () => {
    localStorage.setItem(KEY, '{no es json');
    expect(loadHidden('test', ['A', 'B'])).toEqual([]);
    localStorage.setItem(KEY, JSON.stringify(['A', 'B']));
    expect(loadHidden('test', ['A', 'B'])).toEqual([]);
  });
  it('restaura la selección guardada al crear la tabla', () => {
    localStorage.setItem(KEY, JSON.stringify(['B']));
    TestBed.runInInjectionContext(() => {
      const v = createColumnVisibility(() => cols, 'test');
      expect(v.visible().map(c => c.header)).toEqual(['A']);
      expect(v.hiddenClass()).toBe('hc2');
    });
  });
  it('guarda al cambiar y borra la clave al volver a mostrar todo', () => {
    TestBed.runInInjectionContext(() => {
      const v = createColumnVisibility(() => cols, 'test');
      v.hidden.set(['A']);
      TestBed.flushEffects();
      expect(JSON.parse(localStorage.getItem(KEY)!)).toEqual(['A']);
      v.hidden.set([]);
      TestBed.flushEffects();
      expect(localStorage.getItem(KEY)).toBeNull();
    });
  });
});
