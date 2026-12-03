import { Pipe, PipeTransform } from '@angular/core';

/** Devuelve solo la página pedida. Si la página quedó fuera de rango (p. ej. tras borrar) muestra la última. */
@Pipe({ name: 'paginate', standalone: true })
export class PaginatePipe implements PipeTransform {
  transform<T>(items: T[] | null | undefined, page: number, pageSize: number): T[] {
    const list = items ?? [];
    const size = Math.max(1, pageSize);
    const last = Math.max(1, Math.ceil(list.length / size));
    const current = Math.min(Math.max(1, page), last);
    return list.slice((current - 1) * size, current * size);
  }
}
