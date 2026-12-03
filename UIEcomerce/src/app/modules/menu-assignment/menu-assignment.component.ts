import { ColumnPickerComponent } from 'shared/components/column-picker.component';
import { ExportColumn } from 'shared/services/export.service';
import { createColumnVisibility } from 'shared/utils/column-visibility';
import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { ToastrService } from 'ngx-toastr';
import { environment } from 'environments/environment';
import { AuthService } from 'shared/services/auth.service';
import { MenuAccessService } from 'shared/services/menu-access.service';
import { MenuNode } from 'shared/utils/menu-urls';
import { ROLES } from 'shared/config/role-routes';

interface UserRow { Id: string; FirstName: string; LastName: string; Email: string; role: string; }

/**
 * Asignación de menús por usuario (solo ADMIN / SUPER_ADMIN).
 * Lee  GET /menus (catálogo) y GET /users/:id/menus; guarda con PUT /users/:id/menus.
 */
@Component({
  selector: 'app-menu-assignment',
  standalone: true,
  imports: [ColumnPickerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
  <section class="max-w-5xl mx-auto p-4 md:p-6">
    <h1 class="text-2xl font-bold text-gray-900">Asignar menús a usuarios</h1>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <p class="text-sm text-gray-500 mt-1">Cada usuario solo verá en su sidebar lo que marques acá.</p>
      <app-column-picker [columns]="userColumns" [hidden]="cols.hidden()" (hiddenChange)="cols.hidden.set($event)" />
    </div>

    <div class="mt-6 grid gap-6 md:grid-cols-3">
      <ul class="md:col-span-1 rounded-xl bg-white shadow-sm divide-y max-h-[70vh] overflow-auto" aria-label="Usuarios">
        @for (u of users(); track u.Id) {
          <li>
            <button type="button" (click)="select(u)"
                    class="w-full text-left px-4 py-3 hover:bg-gray-50 focus:outline-none focus:bg-gray-50"
                    [class.bg-indigo-50]="selected()?.Id === u.Id">
              <span class="block font-medium text-gray-900">{{ u.FirstName }} {{ u.LastName }}</span>
              @if (show('Email') || show('Rol')) {
                <span class="block text-xs text-gray-500">{{ show('Email') ? u.Email : '' }}{{ show('Email') && show('Rol') ? ' · ' : '' }}{{ show('Rol') ? u.role : '' }}</span>
              }
            </button>
          </li>
        } @empty { <li class="px-4 py-6 text-gray-400 text-sm">Sin usuarios</li> }
      </ul>

      <div class="md:col-span-2 rounded-xl bg-white shadow-sm p-5">
        @if (selected(); as u) {
          <h2 class="font-semibold text-gray-900">{{ u.FirstName }} {{ u.LastName }} <span class="text-xs text-gray-500">({{ u.role }})</span></h2>

          @if (blocked()) {
            <p role="alert" class="mt-3 text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded p-3">
              Solo un SUPER_ADMIN puede modificar los menús de un administrador.
            </p>
          }

          <ul class="mt-4 space-y-3">
            @for (m of catalog(); track m.Id) {
              <li class="border border-gray-100 rounded-lg p-3">
                @if (m.HasSubMenu) {
                  <p class="font-medium text-gray-800">{{ m.Name }}</p>
                  <ul class="mt-2 ml-2 space-y-1">
                    @for (s of m.SubMenu; track s.Id) {
                      <li>
                        <label class="flex items-center gap-2 text-sm">
                          <input type="checkbox" [checked]="has(m.Id, s.Id)" [disabled]="blocked()" (change)="toggleSub(m.Id, s.Id)" />
                          {{ s.Name }}
                        </label>
                      </li>
                    }
                  </ul>
                } @else {
                  <label class="flex items-center gap-2 font-medium text-gray-800">
                    <input type="checkbox" [checked]="hasMenu(m.Id)" [disabled]="blocked()" (change)="toggleMenu(m.Id)" />
                    {{ m.Name }}
                  </label>
                }
              </li>
            }
          </ul>

          <button type="button" (click)="save()" [disabled]="saving() || blocked()"
                  class="mt-5 px-5 py-2 rounded-lg bg-[#605cbf] text-white font-medium hover:bg-[#4d49a8] disabled:bg-gray-300">
            {{ saving() ? 'Guardando…' : 'Guardar menús' }}
          </button>
        } @else {
          <p class="text-gray-400">Elegí un usuario de la lista.</p>
        }
      </div>
    </div>
  </section>
  `,
})
export class MenuAssignmentComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly toastr = inject(ToastrService);
  private readonly auth = inject(AuthService);
  private readonly menuAccess = inject(MenuAccessService);
  private readonly api = environment.apiURLlocal;


  /** Datos que se pueden ocultar (se recuerdan en el navegador). */
  readonly userColumns: ExportColumn[] = [
    { header: 'Email', value: () => '' },
    { header: 'Rol', value: () => '' },
  ];
  readonly cols = createColumnVisibility(() => this.userColumns, 'asignar-menus-usuarios');
  readonly show = (header: string) => !this.cols.hidden().includes(header);

  readonly users = signal<UserRow[]>([]);
  readonly catalog = signal<MenuNode[]>([]);
  readonly selected = signal<UserRow | null>(null);
  readonly saving = signal(false);
  /** menuId → submenús marcados (vacío para menús sin submenús, pero presente si el menú está asignado). */
  private readonly picked = signal<Map<string, Set<string>>>(new Map());

  readonly blocked = computed(() => {
    const u = this.selected();
    return !!u && this.auth.role() !== ROLES.SUPER_ADMIN && (u.role === ROLES.ADMIN || u.role === ROLES.SUPER_ADMIN);
  });

  ngOnInit(): void {
    this.http.get<any[]>(`${this.api}users`).subscribe(list =>
      this.users.set(list.map(u => ({
        Id: u.Id, FirstName: u.FirstName, LastName: u.LastName, Email: u.Email,
        role: u.Accounts?.[0]?.Role?.Name ?? '—',
      }))));
    this.http.get<MenuNode[]>(`${this.api}menus`).subscribe(m => this.catalog.set(m.filter((x: any) => x.State !== 0)));
  }

  select(u: UserRow): void {
    this.selected.set(u);
    this.http.get<{ menus: MenuNode[] }>(`${this.api}users/${u.Id}/menus`).subscribe({
      next: r => this.picked.set(new Map(r.menus.map(m => [m.Id, new Set(m.SubMenu.map(s => s.Id))]))),
      error: e => { this.picked.set(new Map()); this.toastr.error(e?.message ?? 'No se pudo cargar la asignación'); },
    });
  }

  readonly has = (menuId: string, subId: string) => this.picked().get(menuId)?.has(subId) ?? false;
  readonly hasMenu = (menuId: string) => this.picked().has(menuId);

  toggleMenu(menuId: string): void {
    this.picked.update(p => { const n = new Map(p); n.has(menuId) ? n.delete(menuId) : n.set(menuId, new Set()); return n; });
  }

  toggleSub(menuId: string, subId: string): void {
    this.picked.update(p => {
      const n = new Map(p);
      const subs = new Set(n.get(menuId) ?? []);
      subs.has(subId) ? subs.delete(subId) : subs.add(subId);
      subs.size ? n.set(menuId, subs) : n.delete(menuId);
      return n;
    });
  }

  save(): void {
    const u = this.selected();
    if (!u || this.blocked()) return;
    this.saving.set(true);
    const menus = [...this.picked()].map(([menuId, subs]) => ({ menuId, subMenuIds: [...subs] }));

    this.http.put(`${this.api}users/${u.Id}/menus`, { menus }).subscribe({
      next: () => {
        this.saving.set(false);
        this.toastr.success('Menús actualizados', 'Panda');
        this.menuAccess.reload().subscribe();   // por si editó su propio usuario
      },
      error: e => { this.saving.set(false); this.toastr.error(e?.message ?? 'No se pudo guardar', 'Panda'); },
    });
  }
}
