import { Injectable } from '@angular/core';

export interface ExportColumn<T = any> {
  header: string;
  /** Posición (1 = primera) de la columna en la tabla de pantalla; permite ocultarla desde el selector de columnas. */
  tableIndex?: number;
  /** Valor de la celda tal como se quiere exportar (ya formateado: fechas dd/MM/yyyy, etc.). */
  value: (row: T) => string | number | null | undefined;
}

/** Exporta tablas a CSV (compatible con Excel) y PDF. Recibe las filas ya filtradas y ordenadas. */
@Injectable({ providedIn: 'root' })
export class ExportService {

  /** Fecha ISO → dd/MM/yyyy; vacío → ''. Helper para definir columnas. */
  static date(v: unknown): string {
    if (!v) return '';
    const d = new Date(v as string);
    return isNaN(d.getTime()) ? String(v) : d.toLocaleDateString('es-AR');
  }

  toCsv<T>(columns: ExportColumn<T>[], rows: T[], filename: string): void {
    const esc = (v: unknown): string => {
      let s = v == null ? '' : String(v);
      // Evita la inyección de fórmulas al abrir el CSV en Excel/Sheets.
      if (/^[=+\-@\t\r]/.test(s) && isNaN(Number(s))) s = "'" + s;
      return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const lines = [columns.map(c => esc(c.header)).join(';'), ...rows.map(r => columns.map(c => esc(c.value(r))).join(';'))];
    // BOM + ";" para que Excel en español abra bien tildes y columnas.
    this.download(new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }), `${this.stamp(filename)}.csv`);
  }

  async toPdf<T>(title: string, columns: ExportColumn<T>[], rows: T[], filename: string): Promise<void> {
    // Carga diferida: la librería de PDF solo se descarga cuando se usa.
    const [{ jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
    const doc = new jsPDF({ orientation: columns.length > 5 ? 'landscape' : 'portrait', unit: 'pt', format: 'a4' });
    const width = doc.internal.pageSize.getWidth();

    doc.setFontSize(16).text(title, 40, 44);
    doc.setFontSize(9).setTextColor(110)
      .text(`Generado el ${new Date().toLocaleString('es-AR')} · ${rows.length} registro(s)`, 40, 60);

    autoTable(doc, {
      startY: 76,
      head: [columns.map(c => c.header)],
      body: rows.map(r => columns.map(c => String(c.value(r) ?? ''))),
      styles: { fontSize: 8, cellPadding: 4, overflow: 'linebreak' },
      headStyles: { fillColor: [79, 70, 229] },
      alternateRowStyles: { fillColor: [247, 247, 250] },
      margin: { left: 40, right: 40, bottom: 40 },
      didDrawPage: () => {
        doc.setFontSize(8).setTextColor(140)
          .text(`Página ${doc.getNumberOfPages()}`, width - 40, doc.internal.pageSize.getHeight() - 20, { align: 'right' });
      },
    });
    doc.save(`${this.stamp(filename)}.pdf`);
  }

  private stamp(name: string): string {
    return `${name}-${new Date().toISOString().slice(0, 10)}`;
  }

  private download(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
