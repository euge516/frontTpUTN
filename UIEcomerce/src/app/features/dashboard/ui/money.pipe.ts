import { Pipe, PipeTransform } from '@angular/core';
import { environment } from 'environments/environment';

/** Moneda del sistema en formato es-AR ("$ 5.808,00"), igual en tarjetas, tablas y gráficas. */
@Pipe({ name: 'money', standalone: true })
export class MoneyPipe implements PipeTransform {
  private static readonly fmt = new Intl.NumberFormat('es-AR', { style: 'currency', currency: environment.currency });
  transform(value: number | null | undefined): string { return MoneyPipe.fmt.format(value ?? 0); }
}
