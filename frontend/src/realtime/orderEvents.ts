import { HttpTransportType, HubConnectionBuilder, LogLevel, type HubConnection } from '@microsoft/signalr';
import { Subject } from 'rxjs';
import type { OrderStatusChangedEvent, OrderTimelineUpdatedEvent } from '@/types/orders';

/**
 * Subject (RxJS) = um "EventEmitter melhorado": stream de eventos que qualquer parte do app
 * pode assinar (subscribe) e cancelar (unsubscribe). É o padrão Observer.
 * O SignalR (WebSocket) empurra os eventos do servidor para dentro deste stream.
 */
export const orderEvents$ = new Subject<OrderStatusChangedEvent>();

/** Cada passo da saga (estoque reservado, cobrança solicitada...) para a linha do tempo do pedido. */
export const orderTimeline$ = new Subject<OrderTimelineUpdatedEvent>();

let connection: HubConnection | null = null;

export async function startOrderEvents(getToken: () => Promise<string>) {
  if (connection) return;

  connection = new HubConnectionBuilder()
    .withUrl('/hubs/orders', {
      accessTokenFactory: getToken,
      // o Gateway (Ocelot) repassa só WebSocket → pula a negociação HTTP
      skipNegotiation: true,
      transport: HttpTransportType.WebSockets,
    })
    .withAutomaticReconnect()
    .configureLogging(LogLevel.Warning)
    .build();

  connection.on('OrderStatusChanged', (event: OrderStatusChangedEvent) => orderEvents$.next(event));
  connection.on('OrderTimelineUpdated', (event: OrderTimelineUpdatedEvent) => orderTimeline$.next(event));

  try {
    await connection.start();
  } catch (error) {
    console.warn('[realtime] não foi possível conectar ao hub de pedidos', error);
  }
}

export async function stopOrderEvents() {
  const current = connection;
  connection = null;
  await current?.stop();
}