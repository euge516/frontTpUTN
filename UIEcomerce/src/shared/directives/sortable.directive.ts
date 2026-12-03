import { Directive, HostBinding, HostListener, input, output } from '@angular/core';
import { SortState } from 'shared/pipes/sort-by.pipe';

/**
 * Encabezado de columna ordenable: `<th sortable="Name" [sort]="sort()" (sortChange)="sort.set($event)">`.
 * Clics: ascendente → descendente → sin orden. Accesible por teclado (Enter/Espacio) y con aria-sort.
 */
@Directive({ selector: 'th[sortable]', standalone: true })
export class SortableDirective {
  sortable = input.required<string>();
  sort = input<SortState | null>(null);
  sortChange = output<SortState | null>();

  @HostBinding('class.sortable-th') readonly cls = true;
  @HostBinding('attr.tabindex') readonly tab = 0;
  @HostBinding('attr.role') readonly role = 'columnheader';

  @HostBinding('attr.aria-sort') get ariaSort() {
    const s = this.sort();
    return s && s.key === this.sortable() ? (s.dir === 'asc' ? 'ascending' : 'descending') : 'none';
  }

  @HostListener('click')
  @HostListener('keydown.enter')
  @HostListener('keydown.space', ['$event'])
  toggle(event?: Event): void {
    event?.preventDefault();
    const s = this.sort(), key = this.sortable();
    if (!s || s.key !== key) this.sortChange.emit({ key, dir: 'asc' });
    else if (s.dir === 'asc') this.sortChange.emit({ key, dir: 'desc' });
    else this.sortChange.emit(null);
  }
}
