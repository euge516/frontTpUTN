import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { ExportColumn, ExportService } from 'shared/services/export.service';

/** Botones Exportar CSV / PDF. Exporta `rows` completo (todas las páginas, con búsqueda, filtros y orden aplicados). */
@Component({
  selector: 'app-table-export',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
  <div class="flex items-center gap-2">
    <button type="button" class="inline-flex items-center gap-2 h-11 px-3 rounded-lg border border-gray-300 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40"
            [disabled]="!rows().length" (click)="csv()" title="Exportar a CSV (Excel)">
      <i class="fas fa-file-csv text-green-600" aria-hidden="true"></i> CSV
    </button>
    <button type="button" class="inline-flex items-center gap-2 h-11 px-3 rounded-lg border border-gray-300 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40"
            [disabled]="!rows().length || busy()" (click)="pdf()" title="Exportar a PDF">
      <i class="fas fa-file-pdf text-red-600" aria-hidden="true"></i> {{ busy() ? 'Generando…' : 'PDF' }}
    </button>
  </div>
  @if (error()) { <p role="alert" class="text-xs text-red-600 mt-1">{{ error() }}</p> }
  `,
})
export class TableExportComponent {
  private readonly exporter = inject(ExportService);

  columns = input.required<ExportColumn[]>();
  rows = input.required<any[]>();
  title = input.required<string>();
  filename = input.required<string>();

  readonly busy = signal(false);
  readonly error = signal('');

  csv(): void { this.exporter.toCsv(this.columns(), this.rows(), this.filename()); }

  async pdf(): Promise<void> {
    this.busy.set(true); this.error.set('');
    try { await this.exporter.toPdf(this.title(), this.columns(), this.rows(), this.filename()); }
    catch { this.error.set('No se pudo generar el PDF'); }
    finally { this.busy.set(false); }
  }
}
