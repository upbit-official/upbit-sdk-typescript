import * as WS from 'ws';
import type { NodeWebSocket } from './ws-adapter-node';

export interface WebSocketHeartbeatOptions {
  /** Positive ping interval in milliseconds (default: 20000). Set to null to disable automatic pings. */
  pingInterval?: number | null | undefined;
  /** Positive pong timeout in milliseconds (default: 20000). Set to null to keep pings without a pong timeout. */
  pingTimeout?: number | null | undefined;
}

/** A heartbeat belongs to one physical socket; its cleanup never affects another socket. */
export class WebSocketHeartbeat {
  private readonly interval: number | null;
  private readonly timeout: number | null;
  private readonly cleanups = new Map<NodeWebSocket, () => void>();

  constructor(options: WebSocketHeartbeatOptions = {}) {
    this.interval = options.pingInterval === undefined ? 20_000 : options.pingInterval;
    this.timeout = options.pingTimeout === undefined ? 20_000 : options.pingTimeout;
    for (const value of [this.interval, this.timeout]) {
      if (value !== null && (!Number.isFinite(value) || value <= 0 || value > 2_147_483_647)) {
        throw new RangeError('WebSocket ping interval and timeout must be positive milliseconds or null');
      }
    }
  }

  start(socket: NodeWebSocket): void {
    this.stop(socket);
    if (this.interval === null) return;
    const ws = socket.platformSocket;
    let pending: Buffer | undefined;
    let deadline: ReturnType<typeof setTimeout> | undefined;
    let sequence = 0;
    const onPong = (data: Buffer) => {
      if (!pending || !pending.equals(data)) return;
      pending = undefined;
      if (deadline !== undefined) clearTimeout(deadline);
      deadline = undefined;
    };
    ws.on('pong', onPong);
    const timer = setInterval(() => {
      if (socket.readyState !== WS.WebSocket.OPEN || (this.timeout !== null && pending)) return;
      const payload = Buffer.from(String(++sequence));
      if (this.timeout !== null) pending = payload;
      try {
        ws.ping(payload);
      } catch {
        this.stop(socket);
        ws.terminate();
        return;
      }
      if (this.timeout !== null && pending) {
        deadline = setTimeout(() => {
          this.stop(socket);
          if (socket.readyState === WS.WebSocket.OPEN) ws.terminate();
        }, this.timeout);
      }
    }, this.interval);
    this.cleanups.set(socket, () => {
      clearInterval(timer);
      if (deadline !== undefined) clearTimeout(deadline);
      ws.removeListener('pong', onPong);
    });
  }

  stop(socket: NodeWebSocket): void {
    const cleanup = this.cleanups.get(socket);
    this.cleanups.delete(socket);
    cleanup?.();
  }
}
