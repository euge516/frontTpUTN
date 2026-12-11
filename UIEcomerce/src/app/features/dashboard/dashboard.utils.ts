import { WritableSignal } from '@angular/core';
import { Observable } from 'rxjs';

/** Estado de carga de un widget del Dashboard: cada tarjeta/gráfica falla y se recupera por su cuenta. */
export interface Res<T> { status: 'loading' | 'ready' | 'error' | 'forbidden'; data: T | null; error: string; }
export const initial = <T>(): Res<T> => ({ status: 'loading', data: null, error: '' });

/** Carga `obs` en `sig` conservando el dato anterior mientras refresca (sin parpadeo). */
export function track<T>(sig: WritableSignal<Res<T>>, obs: Observable<T>): void {
  sig.update(p => ({ ...p, status: 'loading' }));
  obs.subscribe({
    next: data => sig.set({ status: 'ready', data, error: '' }),
    error: e => sig.set({
      status: e?.status === 403 ? 'forbidden' : 'error', data: null,
      error: e?.message ?? 'No se pudo cargar',
    }),
  });
}

/** Estado visible de un widget: 'loading' solo si todavía no hay datos; 'empty' lo decide quien lo usa. */
export function viewState<T>(r: Res<T>, isEmpty: (d: T) => boolean): 'loading' | 'error' | 'forbidden' | 'empty' | 'ready' {
  if (r.status === 'forbidden') return 'forbidden';
  if (r.status === 'error') return 'error';
  if (!r.data) return 'loading';
  return isEmpty(r.data) ? 'empty' : 'ready';
}

/** Variación porcentual vs período anterior. null si no hay base de comparación. */
export function variation(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

/** Diferencia de caja: contado − esperado (redondeada a centavos). */
export const cashDifference = (counted: number, expected: number) => Math.round((counted - expected) * 100) / 100;

export const todayKey = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
