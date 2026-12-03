import { Injectable, inject, signal } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { environment } from 'environments/environment';
import { TaskService } from './task.service';

export interface OrderNotice { saleId: string; trackingCode: string; status?: string; customer?: string; total?: number; }
export interface Toast { id: number; text: string; }

/** Tiempo real (Socket.IO): pedidos nuevos para el personal y cambios de estado para el cliente. */
@Injectable({ providedIn: 'root' })
export class NotificationsService {
  private readonly tasks = inject(TaskService);
  private socket: Socket | null = null;
  private seq = 0;

  readonly toasts = signal<Toast[]>([]);
  /** Se incrementa con cada evento: las pantallas lo observan para recargar su lista. */
  readonly orderEvents = signal(0);

  connect(): void {
    const token = this.tasks.getJwtToken();
    if (this.socket || !token) return;
    const origin = new URL(environment.apiURLlocal).origin;
    this.socket = io(origin, { auth: { token }, reconnectionDelayMax: 10000 });

    this.socket.on('order:new', (o: OrderNotice) => {
      this.push(`Nuevo pedido online ${o.trackingCode}${o.customer ? ' · ' + o.customer : ''}`);
      this.orderEvents.update(n => n + 1);
    });
    this.socket.on('order:status', (o: OrderNotice) => {
      this.push(`Pedido ${o.trackingCode}: ${o.status}`);
      this.orderEvents.update(n => n + 1);
    });
  }

  disconnect(): void { this.socket?.disconnect(); this.socket = null; }

  dismiss(id: number): void { this.toasts.update(t => t.filter(x => x.id !== id)); }

  private push(text: string): void {
    const id = ++this.seq;
    this.toasts.update(t => [...t.slice(-3), { id, text }]);
    setTimeout(() => this.dismiss(id), 8000);
  }
}
