import type * as WS from 'ws';
import type Upbit from '../../src';
import type { WsPublicWS, WsPublicWSClientOptions } from '../../src/resources/ws-public/ws';
import type { WsPrivateWS } from '../../src/resources/ws-private/ws';
import type { WsInfoWS } from '../../src/resources/ws-info/ws';
import type { WsPublicStreamMessage } from '../../src/resources/ws-public/internal-base';
import type { WsInfoStreamMessage } from '../../src/resources/ws-info/internal-base';
import type { ConnectPublicServerEvent } from '../../src/resources/ws-public/ws-public';
import type { WsStreamManager } from '../../src/lib/ws';

/** Compile-only coverage of the existing facade, unions and writable Node socket. */
export function preservedTypes(
  client: Upbit,
  publicConnection: WsPublicWS,
  privateConnection: WsPrivateWS,
  infoConnection: WsInfoWS,
  replacement: WS.WebSocket,
) {
  for (const connection of [publicConnection, privateConnection, infoConnection]) {
    const socket: WS.WebSocket = connection.socket;
    socket.ping();
    socket.terminate();
    socket.once('message', (data: WS.RawData) => void data);
    connection.socket = replacement;
    connection.sendRaw([new Uint8Array([1]), new Uint8Array([2])]);
  }
  const options: WsPublicWSClientOptions = { maxQueueSize: 4 };
  const simple: WsStreamManager<Extract<ConnectPublicServerEvent, { type: 'ticker' }>> =
    client.wsStream.ticker([], { format: 'SIMPLE_LIST' });
  void [simple, options];
}

export function publicUnion(event: WsPublicStreamMessage): void {
  switch (event.type) {
    case 'connecting':
    case 'open':
    case 'closing':
    case 'close':
    case 'reconnecting':
    case 'reconnected':
    case 'message':
    case 'error':
      break;
    default: {
      const exhaustive: never = event;
      void exhaustive;
    }
  }
  if (event.type === 'close') {
    // @ts-expect-error Public's existing close shape has no close code.
    void event.code;
    // @ts-expect-error New unsent/raw observations are not added to the union.
    void event.unsent;
  }
}

export function infoClose(event: WsInfoStreamMessage): void {
  if (event.type === 'close') {
    const code: number = event.code;
    const reason: string = event.reason;
    void [code, reason];
    // @ts-expect-error The existing close union does not expose queued messages.
    void event.unsent;
  }
}
