import { Injectable, signal } from '@angular/core';
import { TicketData, ZReport } from '@api/pos.api';

export type Printable = { kind: 'ticket'; data: TicketData } | { kind: 'z'; data: ZReport };

/**
 * Impresión con window.print() sobre un área aislada (ver @media print en styles.scss).
 * Funciona con cualquier impresora instalada en el sistema, incluidas las térmicas de 80 mm.
 * Para impresión silenciosa (sin diálogo) ver docs/panda-pos-ventas.md → QZ Tray.
 */
@Injectable({ providedIn: 'root' })
export class PrintService {
  readonly current = signal<Printable | null>(null);

  print(item: Printable): void {
    this.current.set(item);
    // Esperar a que Angular pinte el ticket antes de abrir el diálogo.
    requestAnimationFrame(() => setTimeout(() => window.print(), 50));
  }

  clear(): void { this.current.set(null); }
}
