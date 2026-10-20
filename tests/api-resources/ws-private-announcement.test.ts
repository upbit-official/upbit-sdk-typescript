import type { Announcement, ConnectPrivateServerMessage } from '../../src/resources/ws-private/ws-private';
import { WsPrivateWS } from '../../src/resources/ws-private/ws';
import { webSocketEventType } from '../../src/internal/ws-parser';
function receive(data: string): unknown[] {
  const ws = new WsPrivateWS(new Upbit({ accessKey: 'access', secretKey: 'secret' }));
  const events: unknown[] = [];
  ws.on('event', (event) => events.push(event));
  sockets().at(-1)!.emit('message', Buffer.from(data));
  ws.close();
  return events;
}
import Upbit from '../../src';

type FakeWebSocket = import('node:events').EventEmitter & { readyState: number };

jest.mock('ws', () => {
  const { EventEmitter } = jest.requireActual('node:events') as typeof import('node:events');
  const sockets = ((globalThis as any).__upbitTestSockets ??= []) as FakeWebSocket[];

  class MockWebSocket extends EventEmitter {
    static readonly CONNECTING = 0;
    static readonly OPEN = 1;
    static readonly CLOSING = 2;
    static readonly CLOSED = 3;

    readyState = MockWebSocket.OPEN;
    send = jest.fn();
    close = jest.fn();

    constructor() {
      super();
      sockets.push(this);
    }
  }

  return { WebSocket: MockWebSocket };
});

function sockets(): FakeWebSocket[] {
  return (globalThis as any).__upbitTestSockets as FakeWebSocket[];
}

const defaultEvent = {
  type: 'announcement',
  event_type: 'CREATED',
  stream_type: 'REALTIME',
  timestamp: 1752566400123,
};

const simpleEvent = {
  ty: 'announcement',
  et: 'CREATED',
  st: 'REALTIME',
  tms: 1752566400123,
};

describe('raw private websocket announcement events', () => {
  beforeEach(() => sockets().splice(0));

  test.each([
    ['DEFAULT', defaultEvent, false],
    ['SIMPLE', simpleEvent, false],
    ['JSON_LIST', [defaultEvent], true],
    ['SIMPLE_LIST', [simpleEvent], true],
  ])('preserves %s announcement events', (_format, payload, _isList) => {
    const message = receive(JSON.stringify(payload));
    expect(message).toHaveLength(1);
    const event = message[0];
    expect(event).toEqual(payload);
  });

  test('dispatches every event in a list response', () => {
    const message = receive(JSON.stringify([simpleEvent, { type: 'myAsset', timestamp: 1752566400124 }]));
    const received: string[] = [];

    for (const event of message[0] as unknown[]) received.push(webSocketEventType(event)!);

    expect(received).toEqual(['announcement', 'myAsset']);
  });

  test('typed emitters ignore list envelopes', () => {
    const client = new Upbit({ accessKey: 'access', secretKey: 'secret' });
    const ws = new WsPrivateWS(client);
    const announcements: unknown[] = [];
    const generic: string[] = [];
    const assets: string[] = [];
    ws.on('announcement', (event) => announcements.push(event));
    ws.on('myAsset', (event) => assets.push(webSocketEventType(event)!));
    ws.on('event', (event) => generic.push(webSocketEventType(event)!));

    sockets()[0]!.emit('message', Buffer.from(JSON.stringify([simpleEvent, { type: 'myAsset' }])));

    expect(announcements).toEqual([]);
    expect(assets).toEqual([]);
    expect(generic).toEqual([undefined]);
  });

  test('preserves myOrder precision and myAsset shape in list responses', () => {
    const message = receive(
      '[{"type":"myOrder","price":0.123456789012345678901234567890},{"type":"myAsset","timestamp":1752566400124}]',
    );
    expect(Array.isArray(message)).toBe(true);
    if (!Array.isArray(message)) throw new Error('expected list response');
    const frame = message[0] as unknown[];
    expect(frame[0]).toMatchObject({
      type: 'myOrder',
      price: '0.123456789012345678901234567890',
    });
    expect(frame[1]).toEqual({ type: 'myAsset', timestamp: 1752566400124 });
  });

  test('exports an explicit object-or-list message contract', () => {
    const objectMessage: ConnectPrivateServerMessage = defaultEvent as Announcement;
    const listMessage: ConnectPrivateServerMessage = [defaultEvent as Announcement];
    expect(Array.isArray(objectMessage)).toBe(false);
    expect(Array.isArray(listMessage)).toBe(true);
  });
});
