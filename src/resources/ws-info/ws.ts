import * as WS from 'ws';
import type { Upbit } from '../../client';
import { NodeWebSocket } from '../../internal/ws-adapter-node';
import { WebSocketHeartbeat, type WebSocketHeartbeatOptions } from '../../internal/ws-heartbeat';
import { streamCompat, type StreamCompatHooks } from '../../internal/ws-stream-compat';
import { WsInfoWSBase, type WsInfoWSBaseOptions } from './ws-base';
export type { WsInfoWSReconnectOptions } from './ws-base';
import { createJwtToken } from '../../lib/jwtAuth';
import { UpbitError } from '../../core/error';

export interface WsInfoWSClientOptions
  extends WS.ClientOptions,
    WsInfoWSBaseOptions,
    WebSocketHeartbeatOptions {}

export class WsInfoWS extends WsInfoWSBase<NodeWebSocket> {
  socket!: WS.WebSocket;
  private _wsOptions: WS.ClientOptions;
  private _heartbeat: WebSocketHeartbeat;

  constructor(
    client: Upbit,
    parameters?: Record<string, unknown> | undefined,
    options?: WsInfoWSClientOptions | null | undefined,
  ) {
    super(client, parameters, options ?? undefined);
    this._heartbeat = new WebSocketHeartbeat(options ?? undefined);
    const {
      reconnect: _reconnect,
      maxQueueSize: _maxQueueSize,
      pingInterval: _pingInterval,
      pingTimeout: _pingTimeout,
      ...wsOptions
    } = options ?? {};
    this._wsOptions = wsOptions;
    this._connectInitial();
  }

  protected override _readTransport(bound: NodeWebSocket): NodeWebSocket {
    return this.socket === bound.platformSocket ? bound : new NodeWebSocket(this.socket);
  }

  protected override _writeTransport(transport: NodeWebSocket): void {
    this.socket = transport.platformSocket;
  }

  protected override _onSocketOpen(socket: NodeWebSocket): void {
    this._heartbeat.start(socket);
  }

  protected override _onSocketClose(socket: NodeWebSocket): void {
    this._heartbeat.stop(socket);
  }

  protected override _createSocket(url: URL, authHeaders: Record<string, string>): NodeWebSocket {
    return new NodeWebSocket(
      new WS.WebSocket(url, {
        ...this._wsOptions,
        headers: this._client._buildWebSocketHandshakeHeaders(authHeaders, this._wsOptions.headers),
      }),
    );
  }

  protected override _authHeaders(): Record<string, string> {
    const { accessKey, secretKey } = this._client;
    if (!accessKey || !secretKey) {
      throw new UpbitError('Info WebSocket requires accessKey and secretKey');
    }
    return { Authorization: `Bearer ${createJwtToken(accessKey, secretKey)}` };
  }
}

/** Internal factory installs legacy policy before initial CONNECTING/open/error. */
export function createWsInfoStream(
  client: Upbit,
  hooks: StreamCompatHooks,
  heartbeat: WebSocketHeartbeatOptions = {},
): WsInfoWS {
  const options = { ...heartbeat, [streamCompat]: hooks } as WsInfoWSClientOptions;
  return new WsInfoWS(client, undefined, options);
}
