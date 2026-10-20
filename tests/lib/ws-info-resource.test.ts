import Upbit from '@upbit-official/upbit-sdk';
import { WsInfoWS } from '../../src/resources/ws-info/ws';
jest.mock('ws', () => {
  const { EventEmitter } = jest.requireActual('node:events');
  class MockSocket extends EventEmitter {
    static CONNECTING = 0;
    static OPEN = 1;
    static CLOSING = 2;
    static CLOSED = 3;
    readyState = 1;
    send() {}
    ping() {}
    close(code = 1000, reason = '') {
      this.readyState = 3;
      this['emit']('close', code, Buffer.from(reason));
    }
  }
  return { WebSocket: MockSocket };
});

test('binary SIMPLE_LIST preserves one common list event', () => {
  const client = new Upbit({ accessKey: 'access', secretKey: 'secret' });
  const connection = new WsInfoWS(client);
  const received: string[] = [];
  connection.on('event', (event) =>
    received.push(...(event as unknown as Array<{ ind: string }>).map((item) => item.ind)),
  );
  const payload = [
    {
      ty: 'indicator',
      cd: 'KRW-BTC',
      tf: '5m',
      ind: 'rsi',
      p: { p: 14 },
      v: { rsi: 55.5 },
      cdttmu: '2026-09-03T04:50:00',
      tms: 1788411301095,
      st: 'REALTIME',
    },
    {
      ty: 'indicator',
      cd: 'KRW-BTC',
      tf: '5m',
      ind: 'macd',
      p: { f: 12, s: 26, sgp: 9 },
      v: { macd: 3, macds: 2, hist: 1 },
      cdttmu: '2026-09-03T04:50:00',
      tms: 1788411301095,
      st: 'REALTIME',
    },
  ];
  const bytes = Buffer.from(JSON.stringify(payload));
  connection.socket.emit('message', bytes, true);
  expect(received).toEqual(['rsi', 'macd']);
});

test('binary signal lists stay on the common event and retain RSI conditions', () => {
  const connection = new WsInfoWS(new Upbit({ accessKey: 'access', secretKey: 'secret' }));
  const received: string[] = [];
  connection.on('event', (event) =>
    received.push(...(event as unknown as Array<{ tr: string }>).map((item) => item.tr)),
  );
  const payload = {
    ty: 'indicator_signal',
    cd: 'KRW-BTC',
    tf: '5m',
    ind: 'rsi',
    p: { p: 14 },
    v: { rsi: 19.5 },
    tr: 'oversold',
    ep: { th: 20 },
    cdttmu: '2026-09-03T04:50:00',
    tms: 1788411301095,
    st: 'REALTIME',
  };
  connection.socket.emit('message', Buffer.from(JSON.stringify([payload, payload])), true);
  expect(received).toEqual(['oversold', 'oversold']);
  connection.close();
});
