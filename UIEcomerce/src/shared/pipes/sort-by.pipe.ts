import { Pipe, PipeTransform } from '@angular/core';

export type SortDir = 'asc' | 'desc';
export interface SortState { key: string; dir: SortDir; }
export type SortAccessors<T> = Record<string, (item: T) => unknown>;

const byPath = (obj: any, path: string): unknown => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);

const isEmpty = (v: unknown) => v === null || v === undefined || v === '';

function compare(a: unknown, b: unknown): number {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  // Fechas ISO (llegan como string desde la API) y números como texto (BigInt/Decimal) se comparan por valor.
  const na = Number(a), nb = Number(b);
  if (typeof a !== 'object' && typeof b !== 'object' && a !== '' && b !== '' && !isNaN(na) && !isNaN(nb)) return na - nb;
  const da = Date.parse(String(a)), db = Date.parse(String(b));
  if (/^\d{4}-\d{2}-\d{2}/.test(String(a)) && !isNaN(da) && !isNaN(db)) return da - db;
  return String(a).localeCompare(String(b), 'es', { numeric: true, sensitivity: 'base' });
}

/** Ordena por una columna (ruta con puntos, o un accessor propio). Vacíos siempre al final. No muta la lista. */
@Pipe({ name: 'sortBy', standalone: true })
export class SortByPipe implements PipeTransform {
  transform<T>(items: T[] | null | undefined, sort: SortState | null, accessors: SortAccessors<T> = {}): T[] {
    const list = items ?? [];
    if (!sort) return list;
    const get = accessors[sort.key] ?? ((i: T) => byPath(i, sort.key));
    const factor = sort.dir === 'asc' ? 1 : -1;
    return [...list].sort((x, y) => {
      const a = get(x), b = get(y);
      if (isEmpty(a) || isEmpty(b)) return isEmpty(a) === isEmpty(b) ? 0 : isEmpty(a) ? 1 : -1;
      return compare(a, b) * factor;
    });
  }
}
