import { Pipe, PipeTransform } from '@angular/core';
import { SortAccessors } from './sort-by.pipe';

export type ColumnFilters = Record<string, string>;

const norm = (v: string) => v.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const byPath = (obj: any, path: string): unknown => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
const ISO = /^(\d{4})-(\d{2})-(\d{2})/;

/** Texto buscable de una celda. Las fechas ISO también se pueden buscar como dd/MM/yyyy (como se ven en pantalla). */
function cellText(value: unknown): string {
  if (value == null) return '';
  const raw = value instanceof Date ? value.toISOString() : String(value);
  const m = ISO.exec(raw);
  return m ? `${raw} ${m[3]}/${m[2]}/${m[1]}` : raw;
}

/**
 * Filtro por columna: cada columna con texto debe contener lo escrito (sin importar mayúsculas ni tildes);
 * las columnas se combinan con "Y". Usa la misma clave y accessors que `sortBy`.
 */
@Pipe({ name: 'columnFilter', standalone: true })
export class ColumnFilterPipe implements PipeTransform {
  transform<T>(items: T[] | null | undefined, filters: ColumnFilters | null | undefined, accessors: SortAccessors<T> = {}): T[] {
    const list = items ?? [];
    const active = Object.entries(filters ?? {})
      .map(([key, text]) => [key, norm(text.trim())] as const)
      .filter(([, text]) => text.length > 0);
    if (!active.length) return list;
    return list.filter(item => active.every(([key, text]) => {
      const value = accessors[key] ? accessors[key](item) : byPath(item, key);
      return norm(cellText(value)).includes(text);
    }));
  }
}
