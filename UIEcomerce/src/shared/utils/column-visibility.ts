import { computed, effect, signal } from '@angular/core';
import { ExportColumn } from 'shared/services/export.service';

const PREFIX = 'panda.table-columns.';

/** Lee lo guardado, descartando columnas que ya no existen y sin dejar la tabla sin ninguna columna visible. */
export function loadHidden(storageKey: string | undefined, headers: string[]): string[] {
  if (!storageKey) return [];
  try {
    const raw = JSON.parse(localStorage.getItem(PREFIX + storageKey) ?? '[]');
    if (!Array.isArray(raw)) return [];
    const hidden = raw.filter((h): h is string => typeof h === 'string' && headers.includes(h));
    return hidden.length >= headers.length ? [] : hidden;
  } catch { return []; }   // JSON corrupto o localStorage no disponible
}

function saveHidden(storageKey: string | undefined, hidden: string[]): void {
  if (!storageKey) return;
  try {
    if (hidden.length) localStorage.setItem(PREFIX + storageKey, JSON.stringify(hidden));
    else localStorage.removeItem(PREFIX + storageKey);   // sin ocultas = estado por defecto
  } catch { /* modo privado / cuota llena: simplemente no se recuerda */ }
}

/**
 * Columnas visibles de una tabla. Lo que se oculta en pantalla tampoco se exporta.
 * Con `storageKey` la selección se recuerda en el navegador (una clave por tabla).
 * La tabla recibe `[class]="cols.hiddenClass()"` (ver styles.scss: `hc1`, `hc2`…).
 * Llamar en un inicializador de campo del componente (usa `effect`).
 */
export function createColumnVisibility(columns: () => ExportColumn[], storageKey?: string) {
  const hidden = signal<string[]>(loadHidden(storageKey, columns().map(c => c.header)));
  effect(() => saveHidden(storageKey, hidden()));
  return {
    hidden,
    visible: computed(() => columns().filter(c => !hidden().includes(c.header))),
    hiddenClass: computed(() =>
      columns().filter(c => c.tableIndex && hidden().includes(c.header)).map(c => `hc${c.tableIndex}`).join(' ')),
  };
}
