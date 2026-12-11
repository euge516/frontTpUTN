import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, catchError, finalize, map, of, shareReplay, tap } from 'rxjs';
import { environment } from 'environments/environment';
import { TaskService } from './task.service';
import { MenuNode, isUrlAllowed } from 'shared/utils/menu-urls';

/**
 * Menú del usuario logueado, tal como está asignado en BD (GET /menus/me).
 * Se cachea por token: si cambia la sesión, se vuelve a pedir.
 */
@Injectable({ providedIn: 'root' })
export class MenuAccessService {
  private readonly http = inject(HttpClient);
  private readonly tasks = inject(TaskService);
  private readonly endpoint = environment.apiURLlocal + 'menus/me';

  readonly menus = signal<MenuNode[]>([]);

  private loadedFor: string | null = null;
  private inflight$: Observable<MenuNode[]> | null = null;

  /** Devuelve el menú (desde caché si la sesión no cambió). Sin sesión → []. */
  ensureLoaded(): Observable<MenuNode[]> {
    const token = this.tasks.getJwtToken();
    if (!token) { this.clear(); return of([]); }
    if (this.loadedFor === token) return of(this.menus());
    if (this.inflight$) return this.inflight$;

    this.inflight$ = this.http.get<{ role: string; menus: MenuNode[] }>(this.endpoint).pipe(
      map(r => r.menus ?? []),
      tap(menus => { this.menus.set(menus); this.loadedFor = token; }),
      catchError(() => { this.menus.set([]); return of([] as MenuNode[]); }),
      finalize(() => { this.inflight$ = null; }),
      shareReplay(1),
    );
    return this.inflight$;
  }

  /** Menú público para visitantes (sin sesión). */
  publicMenus(): Observable<MenuNode[]> {
    return this.http.get<{ menus: MenuNode[] }>(environment.apiURLlocal + 'menus/public').pipe(
      map(r => r.menus ?? []),
      catchError(() => of([] as MenuNode[])),
    );
  }

  /** Fuerza recarga (p. ej. después de que un admin cambia asignaciones). */
  reload(): Observable<MenuNode[]> {
    this.loadedFor = null;
    return this.ensureLoaded();
  }

  clear(): void {
    this.loadedFor = null;
    this.inflight$ = null;
    this.menus.set([]);
  }

  isAllowed(url: string): boolean {
    return isUrlAllowed(url, this.menus());
  }
}
