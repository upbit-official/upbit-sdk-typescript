import Upbit from '@upbit-official/upbit-sdk';
import { parseWebSocketMessage } from '../../src/internal/ws-parser';
import { jsonParseFloat } from '../../src/lib/jsonParseFloat';
const parseInfoEvents = (data: string) => parseWebSocketMessage<ConnectInfoServerEvent>(data)?.events ?? [];
import type { WsIndicatorSignalSubscription } from '../../src/lib/ws';
import type { ConnectInfoClientEvent, ConnectInfoServerEvent } from '../../src/resources/ws-info/ws-info';
import fixture from './fixtures/ws_indicator_signal.json';

for (const sample of fixture.cases) {
  test.each([false, true])(`${sample.indicator} DEFAULT/SIMPLE and list formats (list=%s)`, (list) => {
    for (const payload of [sample.default_payload, sample.simple_payload]) {
      const events = parseInfoEvents(JSON.stringify(list ? [payload] : payload));
      expect(events).toEqual([
        jsonParseFloat(
          JSON.stringify(payload),
          (key, path) =>
            path.length === 1 &&
            (((path[0] === 'params' || path[0] === 'p') && !['type', 't'].includes(key)) ||
              ((path[0] === 'event_params' || path[0] === 'ep') &&
                ['threshold', 'th', 'multiplier', 'mul'].includes(key))),
        ),
      ]);
    }
  });
}

const oversold: WsIndicatorSignalSubscription = {
  codes: ['KRW-BTC'],
  timeframe: '5m',
  indicators: [{ type: 'rsi', params: { period: 14 }, trigger: 'oversold', event_params: { threshold: 20 } }],
};

test('signal convenience and mixed request preserve nested options and enforce combined limit', () => {
  const client = new Upbit({ accessKey: 'access', secretKey: 'secret' });
  const { codes, ...options } = oversold;
  expect(client.wsStream.indicatorSignal(codes, options)).toBeDefined();
  const indicator = {
    codes: ['KRW-ETH'],
    timeframe: '15m' as const,
    indicators: [{ type: 'rsi' as const, params: { period: 14 as const } }],
  };
  expect(
    client.wsStream.subscribeInfo({ indicator, indicatorSignal: [oversold], format: 'SIMPLE_LIST' }),
  ).toBeDefined();
  const request: ConnectInfoClientEvent = [
    { ticket: 't' },
    { ...indicator, type: 'indicator' },
    { ...oversold, type: 'indicator_signal' },
    { format: 'SIMPLE_LIST' },
  ];
  expect(JSON.parse(JSON.stringify(request))[2].indicators[0].event_params).toEqual({ threshold: 20 });
  const hundred = { ...oversold, codes: Array.from({ length: 100 }, (_, i) => `KRW-${i}`) };
  expect(client.wsStream.subscribeInfo({ indicatorSignal: hundred })).toBeDefined();
  expect(client.wsStream.subscribeInfo({ indicator, indicatorSignal: hundred })).toBeDefined();
});

test('mixed response union narrows type, indicator, and RSI trigger with required fields', () => {
  function numericValue(event: ConnectInfoServerEvent): number {
    if (event.type === 'indicator_signal' && event.indicator === 'rsi') {
      const threshold: 20 | 30 | 70 | 80 = event.event_params.threshold;
      if (event.trigger === 'oversold') {
        const low: 20 | 30 = event.event_params.threshold;
        return low + Number(event.value.rsi);
      }
      return threshold + Number(event.value.rsi);
    }
    if (event.indicator === 'macd') return Number(event.value.histogram);
    return event.timestamp;
  }
  const sample = fixture.cases.find((item) => item.indicator === 'rsi')!.default_payload;
  const result = parseInfoEvents(
    JSON.stringify({ ...sample, trigger: 'oversold', event_params: { threshold: 20 } }),
  );
  expect(numericValue(result[0]! as ConnectInfoServerEvent)).toBe(20 + (sample.value as { rsi: number }).rsi);
});
