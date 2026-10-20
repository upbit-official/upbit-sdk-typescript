import { WsPublicWS } from '../../src/resources/ws-public/ws';
import { WsPrivateWS } from '../../src/resources/ws-private/ws';
import { WsInfoWS } from '../../src/resources/ws-info/ws';
type SocketOptions = { headers?: Record<string, string> };

interface MockSocket {
  url: string;
  sent: string[];
  readyState: number;
  pingCount: number;
  readonly options: SocketOptions;
  emit(event: string, ...args: unknown[]): boolean;
  open(): void;
  close(code?: number, reason?: string): void;
}

const mockSockets: MockSocket[] = [];

jest.mock('ws', () => {
  const { EventEmitter } = jest.requireActual<typeof import('node:events')>('node:events');

  class MockWebSocket extends EventEmitter {
    static CONNECTING = 0;
    static OPEN = 1;
    static CLOSED = 3;

    readyState = MockWebSocket.CONNECTING;
    pingCount = 0;
    readonly options: SocketOptions;
    readonly url: string;
    sent: string[] = [];

    constructor(_url: string | URL, options: SocketOptions = {}) {
      super();
      this.options = options;
      this.url = String(_url);
      mockSockets.push(this);
    }

    send(data: string): void {
      this.sent.push(data);
    }

    ping(): void {
      this.pingCount++;
    }

    close(code = 1000, reason = ''): void {
      this.readyState = MockWebSocket.CLOSED;
      this.emit('close', code, Buffer.from(reason));
    }

    open(): void {
      this.readyState = MockWebSocket.OPEN;
      this.emit('open');
    }
  }

  return { WebSocket: MockWebSocket };
});

import Upbit from '@upbit-official/upbit-sdk';
import { VERSION } from '../../src/version';

const identityHeaders = {
  'x-upbit-client-type': 'sdk',
  'x-upbit-client-name': 'upbit-typescript',
};

function normalizedHeaders(socket: MockSocket): Record<string, string> {
  const entries = Object.entries(socket.options.headers ?? {}).map(([name, value]) => [
    name.toLowerCase(),
    value,
  ]);
  const normalized = Object.fromEntries(entries);
  expect(Object.keys(normalized)).toHaveLength(entries.length);
  return normalized;
}

function expectHandshakeHeaders(socket: MockSocket, customValue: string, privateConnection: boolean): void {
  const headers = normalizedHeaders(socket);
  expect(headers).toMatchObject(identityHeaders);
  expect(headers['x-upbit-client-version']).toBeTruthy();
  expect(headers['x-upbit-runtime']).toBe('node');
  expect(headers['x-upbit-runtime-version']).toBe(process.version);
  expect(headers['x-custom']).toBe(customValue);
  expect(Boolean(headers['authorization'])).toBe(privateConnection);
}

async function waitForSocketCount(count: number): Promise<void> {
  for (let attempt = 0; attempt < 10 && mockSockets.length < count; attempt++) {
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
  }
}

beforeEach(() => {
  mockSockets.length = 0;
});

test.each([
  ['public', false],
  ['private', true],
] as const)(
  'direct %s resource sends headers on initial connect and reconnect',
  async (_, privateConnection) => {
    const client = new Upbit({
      baseURL: 'https://api.upbit.com',
      accessKey: privateConnection ? 'access' : null,
      secretKey: privateConnection ? 'secret' : null,
      defaultHeaders: { 'X-Custom': 'client' },
    });
    const options = {
      headers: { 'X-Custom': 'connection' },
      reconnect: { onReconnecting: () => undefined, initialDelay: 0 },
    };
    const connection =
      privateConnection ?
        new WsPrivateWS(client, undefined, options)
      : new WsPublicWS(client, undefined, options);

    expectHandshakeHeaders(mockSockets[0]!, 'connection', privateConnection);
    connection.socket.emit('close', 1006, Buffer.from(''));

    await waitForSocketCount(2);
    expect(mockSockets).toHaveLength(2);
    expectHandshakeHeaders(mockSockets[1]!, 'connection', privateConnection);
    mockSockets[1]!.open();
    await waitForSocketCount(2);
    connection.close();
  },
);

test('direct public resource preserves SIMPLE events on the common listener and surfaces API errors', () => {
  const client = new Upbit({ baseURL: 'https://api.upbit.com' });
  const connection = new WsPublicWS(client);
  const events: unknown[] = [];
  const errors: string[] = [];
  connection.on('event', (event) => events.push(event));
  connection.on('error', (error) => errors.push(error.message));

  mockSockets[0]!.emit('message', Buffer.from('{"ty":"ticker","cd":"KRW-BTC","tms":1}'));
  expect(events).toEqual([{ ty: 'ticker', cd: 'KRW-BTC', tms: 1 }]);

  mockSockets[0]!.emit('message', Buffer.from('{"error":{"name":"WRONG_FORMAT","message":"bad"}}'));
  expect(errors).toEqual([]);
  expect(mockSockets[0]!.readyState).toBe(0);
  connection.close();
});

test('direct info resource preserves headers and sends and cleans up heartbeat pings', () => {
  jest.useFakeTimers();
  const client = new Upbit({
    baseURL: 'https://api.upbit.com',
    accessKey: 'access',
    secretKey: 'secret',
    defaultHeaders: { 'X-Custom': 'client' },
  });
  const connection = new WsInfoWS(client, undefined, { headers: { 'X-Custom': 'connection' } });
  const socket = mockSockets[0]!;
  expectHandshakeHeaders(socket, 'connection', true);
  socket.open();
  jest.advanceTimersByTime(30_000);
  expect(socket.pingCount).toBe(1);
  connection.close();
  jest.advanceTimersByTime(60_000);
  expect(socket.pingCount).toBe(1);
  jest.useRealTimers();
});

test('direct info resource rebuilds auth and custom headers after reconnect', async () => {
  jest.useFakeTimers();
  const client = new Upbit({
    baseURL: 'https://api.upbit.com',
    accessKey: 'access',
    secretKey: 'secret',
    defaultHeaders: { 'X-Custom': 'client' },
  });
  const connection = new WsInfoWS(client, undefined, {
    headers: { 'X-Custom': 'connection' },
    reconnect: { onReconnecting: () => undefined, initialDelay: 0 },
  });
  expectHandshakeHeaders(mockSockets[0]!, 'connection', true);
  mockSockets[0]!.emit('close', 1006, Buffer.from(''));
  await jest.runOnlyPendingTimersAsync();
  expect(mockSockets).toHaveLength(2);
  expectHandshakeHeaders(mockSockets[1]!, 'connection', true);
  mockSockets[1]!.open();
  connection.close();
  jest.useRealTimers();
});

test.each([
  ['public', false],
  ['private', true],
] as const)('wsStream %s sends headers on initial connect and reconnect', async (_, privateConnection) => {
  const client = new Upbit({
    baseURL: 'https://api.upbit.com',
    accessKey: privateConnection ? 'access' : null,
    secretKey: privateConnection ? 'secret' : null,
    defaultHeaders: { 'X-Custom': 'stream' },
  });
  const manager =
    privateConnection ?
      client.wsStream.myAsset({ retryDelayMs: 0 })
    : client.wsStream.ticker(['KRW-BTC'], { retryDelayMs: 0 });
  const iterator = manager[Symbol.asyncIterator]();
  const next = iterator.next();
  expectHandshakeHeaders(mockSockets[0]!, 'stream', privateConnection);
  mockSockets[0]!.open();
  await new Promise<void>((resolve) => setTimeout(resolve, 0));
  mockSockets[0]!.readyState = 3;
  mockSockets[0]!.emit('close', 1006, Buffer.from(''));

  await waitForSocketCount(2);
  expect(mockSockets).toHaveLength(2);
  expectHandshakeHeaders(mockSockets[1]!, 'stream', privateConnection);
  mockSockets[1]!.open();
  await new Promise<void>((resolve) => setTimeout(resolve, 0));
  mockSockets[1]!.emit(
    'message',
    Buffer.from(JSON.stringify(privateConnection ? { type: 'myAsset' } : { type: 'ticker' })),
  );
  await expect(next).resolves.toMatchObject({ done: false });
  await iterator.return(undefined);
});

test('direct connection headers override client defaults case-insensitively', () => {
  const client = new Upbit({
    baseURL: 'https://api.upbit.com',
    accessKey: 'access',
    secretKey: 'secret',
    defaultHeaders: {
      authorization: 'client-auth',
      'x-upbit-client-type': 'client',
    },
  });

  new WsPrivateWS(client, undefined, {
    headers: {
      Authorization: 'connection-auth',
      'X-Upbit-Client-Type': 'connection',
    },
  });

  const headers = normalizedHeaders(mockSockets[0]!);
  expect(headers['authorization']).toBe('connection-auth');
  expect(headers['x-upbit-client-type']).toBe('connection');
});

test.each([
  ['public identity', false, { 'x-upbit-client-type': null }, 'x-upbit-client-type'],
  ['private auth', true, { authorization: null }, 'authorization'],
] as const)('defaultHeaders null removes the %s header', (_, privateConnection, defaultHeaders, removed) => {
  const client = new Upbit({
    baseURL: 'https://api.upbit.com',
    accessKey: privateConnection ? 'access' : null,
    secretKey: privateConnection ? 'secret' : null,
    defaultHeaders,
  });

  if (privateConnection) new WsPrivateWS(client);
  else new WsPublicWS(client);

  expect(normalizedHeaders(mockSockets[0]!)[removed]).toBeUndefined();
});

function userAgentEntries(socket: MockSocket): [string, string][] {
  return Object.entries(socket.options.headers ?? {}).filter(([name]) => name.toLowerCase() === 'user-agent');
}

test.each([
  ['public', false],
  ['private', true],
  ['info', true],
] as const)('%s connection sends the default User-Agent', (kind, authenticated) => {
  const client = new Upbit({
    baseURL: 'https://api.upbit.com',
    accessKey: authenticated ? 'access' : null,
    secretKey: authenticated ? 'secret' : null,
  });

  if (kind === 'public') new WsPublicWS(client);
  else if (kind === 'private') new WsPrivateWS(client);
  else new WsInfoWS(client);

  expect(userAgentEntries(mockSockets[0]!)).toEqual([['user-agent', `Upbit/JS ${VERSION}`]]);
});

test.each([
  [
    'defaultHeaders User-Agent',
    { defaultHeaders: { 'User-Agent': 'client-agent' } },
    undefined,
    'client-agent',
  ],
  [
    'defaultHeaders lowercase user-agent',
    { defaultHeaders: { 'user-agent': 'client-agent' } },
    undefined,
    'client-agent',
  ],
  [
    'connection headers',
    { defaultHeaders: { 'User-Agent': 'client-agent' } },
    { 'USER-AGENT': 'connection-agent' },
    'connection-agent',
  ],
] as const)(
  '%s overrides the default User-Agent and sends only one',
  (_, clientOptions, headers, expected) => {
    const client = new Upbit({ baseURL: 'https://api.upbit.com', ...clientOptions });

    new WsPublicWS(client, undefined, headers ? { headers } : undefined);

    const entries = userAgentEntries(mockSockets[0]!);
    expect(entries).toHaveLength(1);
    expect(entries[0]![1]).toBe(expected);
  },
);

test('User-Agent is preserved on reconnect, including overrides', async () => {
  const client = new Upbit({
    baseURL: 'https://api.upbit.com',
    accessKey: 'access',
    secretKey: 'secret',
  });
  const defaultConnection = new WsPrivateWS(client, undefined, {
    reconnect: { onReconnecting: () => undefined, initialDelay: 0 },
  });
  expect(userAgentEntries(mockSockets[0]!)).toEqual([['user-agent', `Upbit/JS ${VERSION}`]]);
  defaultConnection.socket.emit('close', 1006, Buffer.from(''));
  await waitForSocketCount(2);
  expect(mockSockets).toHaveLength(2);
  expect(userAgentEntries(mockSockets[1]!)).toEqual([['user-agent', `Upbit/JS ${VERSION}`]]);
  mockSockets[1]!.open();
  defaultConnection.close();

  mockSockets.length = 0;
  const overridden = new WsPublicWS(client, undefined, {
    headers: { 'User-Agent': 'connection-agent' },
    reconnect: { onReconnecting: () => undefined, initialDelay: 0 },
  });
  overridden.socket.emit('close', 1006, Buffer.from(''));
  await waitForSocketCount(2);
  expect(mockSockets).toHaveLength(2);
  expect(userAgentEntries(mockSockets[0]!).map(([, value]) => value)).toEqual(['connection-agent']);
  expect(userAgentEntries(mockSockets[1]!).map(([, value]) => value)).toEqual(['connection-agent']);
  mockSockets[1]!.open();
  overridden.close();
});

test('mixed info wrapper resubscribes with fresh auth and delivers an API error without stopping', async () => {
  const client = new Upbit({
    accessKey: 'access',
    secretKey: 'secret',
    defaultHeaders: { 'X-Custom': 'info' },
  });
  const indicator = {
    codes: ['KRW-BTC'],
    timeframe: '5m' as const,
    indicators: [{ type: 'rsi' as const, params: { period: 14 as const } }],
  };
  const indicatorSignal = {
    ...indicator,
    indicators: [
      {
        type: 'rsi' as const,
        params: { period: 14 as const },
        trigger: 'oversold' as const,
        event_params: { threshold: 20 as const },
      },
    ],
  };
  const manager = client.wsStream.subscribeInfo({
    indicator,
    indicatorSignal,
    format: 'SIMPLE_LIST',
    retryDelayMs: 0,
  });
  const iterator = manager[Symbol.asyncIterator]();
  const next = iterator.next();
  const delivered = expect(next).resolves.toMatchObject({
    value: { error: { name: 'INVALID_PARAM', message: 'bad' } },
  });
  const first = mockSockets[0]!;
  expect(first.url).toBe('wss://api.upbit.com/websocket/v1/info');
  expectHandshakeHeaders(first, 'info', true);
  first.open();
  await new Promise<void>((resolve) => setTimeout(resolve, 0));
  expect(JSON.parse(first.sent[0]!)).toEqual([
    { ticket: expect.any(String) },
    { ...indicator, type: 'indicator' },
    { ...indicatorSignal, type: 'indicator_signal' },
    { format: 'SIMPLE_LIST' },
  ]);
  first.readyState = 3;
  first.emit('close', 1006, Buffer.from(''));
  await waitForSocketCount(2);
  const second = mockSockets[1]!;
  expectHandshakeHeaders(second, 'info', true);
  expect(normalizedHeaders(second)['authorization']).not.toBe(normalizedHeaders(first)['authorization']);
  second.open();
  await new Promise<void>((resolve) => setTimeout(resolve, 0));
  expect(JSON.parse(second.sent[0]!).slice(1)).toEqual(JSON.parse(first.sent[0]!).slice(1));
  second.emit('message', Buffer.from('{"error":{"name":"INVALID_PARAM","message":"bad"}}'));
  await delivered;
  await iterator.return(undefined);
  expect(mockSockets).toHaveLength(2);
  manager.close();
});
