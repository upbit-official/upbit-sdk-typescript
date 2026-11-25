import { createHash } from 'node:crypto';
import { createServer, type Socket } from 'node:net';
import Upbit from '../../src';
import { WsPublicWS } from '../../src/resources/ws-public/ws';
import { WsPrivateWS } from '../../src/resources/ws-private/ws';
import { WsInfoWS } from '../../src/resources/ws-info/ws';
import type { WsStreamOptions } from '../../src/lib/ws';

type Kind = 'public' | 'private' | 'info';
type Step = 'drop' | 'reject' | 'message' | { code: number; frames: number };
const kinds: Kind[] = ['public', 'private', 'info'];

function message(kind: Kind, sequence: number) {
  return {
    type:
      kind === 'public' ? 'ticker'
      : kind === 'private' ? 'myAsset'
      : 'indicator',
    sequence: String(sequence),
  };
}

function frame(opcode: number, payload: Buffer): Buffer {
  // All fixture frames fit in the single-byte WebSocket payload length.
  return Buffer.concat([Buffer.from([0x80 | opcode, payload.length]), payload]);
}

async function fixture(kind: Kind, steps: Step[], resource = false) {
  const peers = new Set<Socket>();
  const connections: Socket[] = [];
  const server = createServer((socket) => {
    peers.add(socket);
    socket.on('error', () => {});
    socket.on('close', () => peers.delete(socket));
    let request = '';
    const readRequest = (bytes: Buffer) => {
      request += bytes.toString();
      if (!request.includes('\r\n\r\n')) return;
      socket.off('data', readRequest);
      connections.push(socket);
      const step = steps[connections.length - 1];
      if (step === 'reject' || step === undefined) {
        socket.end('HTTP/1.1 503 Service Unavailable\r\nContent-Length: 0\r\nConnection: close\r\n\r\n');
        return;
      }
      const key = request.match(/Sec-WebSocket-Key: (.+)\r\n/i)![1]!;
      const accept = createHash('sha1')
        .update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11')
        .digest('base64');
      const handshake = Buffer.from(
        'HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n' +
          `Sec-WebSocket-Accept: ${accept}\r\n\r\n`,
      );
      if (step === 'drop') {
        socket.write(handshake);
        socket.once('data', () => socket.destroy());
      } else if (step === 'message') {
        socket.write(Buffer.concat([handshake, frame(1, Buffer.from(JSON.stringify(message(kind, 3))))]));
      } else {
        const data = Array.from({ length: step.frames }, (_, i) =>
          frame(1, Buffer.from(JSON.stringify(message(kind, i + 1)))),
        );
        const code = Buffer.alloc(2);
        code.writeUInt16BE(step.code);
        // One write reproduces a handshake and frames arriving in the same TCP read.
        socket.write(Buffer.concat([handshake, ...data, frame(8, code)]));
        socket.on('data', () => socket.end());
      }
    };
    socket.on('data', readRequest);
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Missing fixture address');
  const client = new Upbit({
    baseURL: `http://127.0.0.1:${address.port}`,
    accessKey: 'test-access',
    secretKey: 'test-secret',
  });
  const onDisconnect = jest.fn();
  const onReconnect = jest.fn();
  const options: WsStreamOptions = { maxRetries: 2, retryDelayMs: 1, onDisconnect, onReconnect };
  const Resource =
    kind === 'public' ? WsPublicWS
    : kind === 'private' ? WsPrivateWS
    : WsInfoWS;
  const connection =
    resource ?
      new Resource(client, undefined, {
        reconnect: { onReconnecting: () => {}, maxRetries: 2, initialDelay: 1, maxDelay: 1 },
      })
    : undefined;
  const states: number[] = [];
  connection?.send([{ ticket: 'initial subscription' }]);
  if (connection) {
    const emitter: { on(event: 'reconnected', listener: () => void): unknown } = connection;
    emitter.on('reconnected', () => {
      states.push(connection.socket.readyState);
      connection.send([{ ticket: 'resubscribed' }]);
    });
  }
  const manager =
    connection ??
    (kind === 'private' ? client.wsStream.myAsset(options)
    : kind === 'info' ?
      client.wsStream.indicator(['KRW-BTC'], { ...options, timeframe: '5m', indicators: [] })
    : client.wsStream.ticker(['KRW-BTC'], options));
  const iterator = manager[Symbol.asyncIterator]();
  return {
    manager,
    states,
    iterator,
    connections,
    onDisconnect,
    onReconnect,
    async cleanup() {
      manager.close();
      for (const socket of peers) socket.destroy();
      await iterator.return?.(undefined);
      await new Promise<void>((resolve) => server.close(() => resolve()));
    },
  };
}

const recoverable = kinds.flatMap((kind) => [1001, 1012, 1013].map((code) => ({ kind, code })));

test.each(recoverable)(
  '$kind retries a replacement handshake followed immediately by $code',
  async ({ kind, code }) => {
    const f = await fixture(kind, ['drop', { code, frames: 0 }, 'message']);
    try {
      expect((await f.iterator.next()).value).toEqual(message(kind, 3));
      expect(f.connections).toHaveLength(3);
      expect(f.onDisconnect.mock.calls.map(([closed]) => closed)).toEqual([1006, code]);
      expect(f.onReconnect).toHaveBeenCalledTimes(2);
    } finally {
      await f.cleanup();
    }
  },
);

test.each(recoverable)(
  '$kind drains replacement data before retrying its immediate $code close',
  async ({ kind, code }) => {
    const f = await fixture(kind, ['drop', { code, frames: 2 }, 'message']);
    try {
      expect((await f.iterator.next()).value).toEqual(message(kind, 1));
      expect((await f.iterator.next()).value).toEqual(message(kind, 2));
      expect(f.connections).toHaveLength(2);
      expect(f.onDisconnect.mock.calls.map(([closed]) => closed)).toEqual([1006]);
      expect((await f.iterator.next()).value).toEqual(message(kind, 3));
      expect(f.connections).toHaveLength(3);
      expect(f.onDisconnect.mock.calls.map(([closed]) => closed)).toEqual([1006, code]);
    } finally {
      await f.cleanup();
    }
  },
);

test.each(kinds.flatMap((kind) => [1000, 1008].map((code) => ({ kind, code }))))(
  '$kind drains replacement data before handling its terminal $code close',
  async ({ kind, code }) => {
    const f = await fixture(kind, ['drop', { code, frames: 2 }]);
    try {
      expect((await f.iterator.next()).value).toEqual(message(kind, 1));
      expect((await f.iterator.next()).value).toEqual(message(kind, 2));
      if (code === 1000) expect((await f.iterator.next()).done).toBe(true);
      else await expect(f.iterator.next()).rejects.toThrow('non-recoverable close code 1008');
      expect(f.connections).toHaveLength(2);
      expect(f.onDisconnect.mock.calls.map(([closed]) => closed)).toEqual([1006, code]);
      expect(f.onReconnect).toHaveBeenCalledTimes(1);
    } finally {
      await f.cleanup();
    }
  },
);

test.each(kinds)('%s leaves failed handshakes in the generated retry loop', async (kind) => {
  const f = await fixture(kind, ['drop', 'reject', { code: 1012, frames: 2 }, 'message']);
  try {
    expect((await f.iterator.next()).value).toEqual(message(kind, 1));
    expect((await f.iterator.next()).value).toEqual(message(kind, 2));
    expect(f.connections).toHaveLength(3);
    expect(f.onDisconnect.mock.calls.map(([code]) => code)).toEqual([1006]);
    expect((await f.iterator.next()).value).toEqual(message(kind, 3));
    expect(f.connections).toHaveLength(4);
    expect(f.onDisconnect.mock.calls.map(([code]) => code)).toEqual([1006, 1012]);
    expect(f.onReconnect).toHaveBeenCalledTimes(3);
  } finally {
    await f.cleanup();
  }
});

test.each(kinds)('%s reports retry exhaustion after draining replacement data', async (kind) => {
  const f = await fixture(kind, ['drop', { code: 1012, frames: 2 }, 'reject', 'reject']);
  try {
    expect((await f.iterator.next()).value).toEqual(message(kind, 1));
    expect((await f.iterator.next()).value).toEqual(message(kind, 2));
    await expect(f.iterator.next()).rejects.toThrow(/reconnect failed after 2 attempts.*1006/);
    expect((await f.iterator.next()).done).toBe(true);
    expect(f.connections).toHaveLength(4);
    expect(f.onDisconnect.mock.calls.map(([code]) => code)).toEqual([1006, 1012]);
    expect(f.onReconnect).toHaveBeenCalledTimes(3);
  } finally {
    await f.cleanup();
  }
});

test.each(kinds)('%s explicit close drains replacement data without dialing again', async (kind) => {
  const f = await fixture(kind, ['drop', { code: 1012, frames: 2 }, 'message']);
  try {
    expect((await f.iterator.next()).value).toEqual(message(kind, 1));
    f.manager.close();
    expect((await f.iterator.next()).value).toEqual(message(kind, 2));
    expect((await f.iterator.next()).done).toBe(true);
    expect(f.connections).toHaveLength(2);
    expect(f.onReconnect).toHaveBeenCalledTimes(1);
  } finally {
    await f.cleanup();
  }
});

test.each(kinds)('%s Resource suppresses success for an immediately closing replacement', async (kind) => {
  const f = await fixture(kind, ['drop', { code: 1000, frames: 2 }], true);
  try {
    const events = [];
    for await (const event of f.iterator) events.push(event);
    expect(f.states).toEqual([]);
    expect(events.filter((event: any) => event.type === 'reconnected')).toEqual([]);
    expect(
      events.filter((event: any) => event.type === 'message').map((event: any) => event.message),
    ).toEqual([message(kind, 1), message(kind, 2)]);
    expect(events.at(-1)).toMatchObject({ type: 'close' });
    expect(f.connections).toHaveLength(2);
  } finally {
    await f.cleanup();
  }
});

test.each(kinds)(
  '%s Resource retries an immediately closing replacement and resubscribes on OPEN',
  async (kind) => {
    const f = await fixture(kind, ['drop', { code: 1012, frames: 2 }, 'message'], true);
    try {
      const messages = [];
      let reconnected = false;
      for await (const event of f.iterator) {
        const value = event as any;
        if (value.type === 'message') messages.push(value.message);
        if (value.type === 'reconnected') reconnected = true;
        if (messages.length === 3 && reconnected) break;
      }
      expect(f.states).toEqual([1]);
      expect(messages).toEqual([message(kind, 1), message(kind, 2), message(kind, 3)]);
      expect(f.connections).toHaveLength(3);
    } finally {
      await f.cleanup();
    }
  },
);

test.each(kinds)(
  '%s Resource exhausts its budget when every replacement closes immediately',
  async (kind) => {
    const f = await fixture(kind, ['drop', { code: 1012, frames: 0 }, { code: 1013, frames: 0 }], true);
    try {
      const events = [];
      for await (const event of f.iterator) events.push(event as any);
      expect(f.states).toEqual([]);
      expect(events.filter((event) => event.type === 'reconnected')).toEqual([]);
      expect(
        events.some((event) => event.type === 'error' && /failed after 2 attempts/.test(event.error.message)),
      ).toBe(true);
      expect(events.at(-1)).toMatchObject({ type: 'close' });
      expect(f.connections).toHaveLength(3);
    } finally {
      await f.cleanup();
    }
  },
);
