import { Pipe, PipeTransform } from '@angular/core';

const norm = (v: string) => v.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Junta todos los valores primitivos del objeto (hasta 3 niveles) para buscar en cualquier columna. */
function haystack(value: unknown, depth = 0): string {
  if (value == null || depth > 3) return '';
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'object')
    return Object.values(value as Record<string, unknown>).map(v => haystack(v, depth + 1)).join(' ');
  return String(value);
}

/**
 * Filtro de tablas: todas las palabras escritas deben aparecer (sin importar mayúsculas ni tildes)
 * en alguna columna del registro. `{{ lista | searchFilter: texto }}`.
 */
@Pipe({ name: 'searchFilter', standalone: true })
export class SearchFilterPipe implements PipeTransform {
  transform<T>(items: T[] | null | undefined, query: string | null | undefined): T[] {
    const list = items ?? [];
    const words = norm((query ?? '').trim()).split(/\s+/).filter(Boolean);
    if (!words.length) return list;
    return list.filter(item => {
      const text = norm(haystack(item));
      return words.every(w => text.includes(w));
    });
  }
}
