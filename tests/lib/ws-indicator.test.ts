import Upbit from '@upbit-official/upbit-sdk';
import type { Indicator } from '../../src/resources/ws-info/ws-info';
import { parseWebSocketMessage } from '../../src/internal/ws-parser';
import { jsonParseFloat } from '../../src/lib/jsonParseFloat';
const parseInfoEvents = (data: string) => parseWebSocketMessage<Indicator>(data)?.events ?? [];
const parseInfoControl = (data: string) => parseWebSocketMessage(data)?.controls[0];

const defaultEvent = {
  type: 'indicator',
  code: 'KRW-BTC',
  timeframe: '5m',
  indicator: 'macd',
  params: { fast: 12, slow: 26, signal_period: 9 },
  value: { macd: 3.0, macd_signal: 2.0, histogram: 1.0 },
  candle_date_time_utc: '2026-09-03T04:50:00',
  timestamp: 1788411301095,
  stream_type: 'REALTIME',
};
const simpleEvent = {
  ty: 'indicator',
  cd: 'KRW-BTC',
  tf: '5m',
  ind: 'macd',
  p: { f: 12, s: 26, sgp: 9 },
  v: { macd: 3.0, macds: 2.0, hist: 1.0 },
  cdttmu: '2026-09-03T04:50:00',
  tms: 1788411301095,
  st: 'REALTIME',
};

test.each([defaultEvent, simpleEvent, [defaultEvent], [simpleEvent]])(
  'preserves four indicator response formats and numbers',
  (payload) => {
    const events = parseInfoEvents(JSON.stringify(payload));
    const event = Array.isArray(payload) ? payload[0] : payload;
    expect(events).toEqual([
      jsonParseFloat(
        JSON.stringify(event),
        (key, path) =>
          path.length === 1 &&
          (path[0] === 'params' || path[0] === 'p') &&
          !['type', 't', 'multiplier', 'm'].includes(key),
      ),
    ]);
  },
);

test('preserves the SIMPLE LIST control envelope', () => {
  const subscription = {
    ty: 'indicator',
    codes: ['KRW-BTC'],
    timeframe: '15m',
    indicators: [{ type: 'rsi', params: { period: 14 } }],
  };
  expect(
    parseInfoControl(JSON.stringify({ mthd: 'LIST_SUBSCRIPTIONS', rslt: [subscription], tckt: 't' })),
  ).toEqual({ mthd: 'LIST_SUBSCRIPTIONS', rslt: [subscription], tckt: 't' });
});

test('empty and control arrays are not cast to indicator events', () => {
  expect(parseInfoEvents('[]')).toEqual([]);
  expect(parseInfoEvents('[{"method":"LIST_SUBSCRIPTIONS","result":[],"ticket":"t"}]')).toEqual([]);
});

test('supports multiple timeframes and the exact 100 subscription boundary', () => {
  const client = new Upbit({ baseURL: 'https://api.upbit.com' });
  expect(
    client.wsStream.indicator(['KRW-BTC'], {
      timeframe: '5m',
      indicators: [{ type: 'rsi', params: { period: 14 } }],
      format: 'DEFAULT',
    }),
  ).toBeDefined();
  const indicator = [
    {
      codes: ['KRW-BTC'],
      timeframe: '5m' as const,
      indicators: [{ type: 'rsi' as const, params: { period: 14 as const } }],
    },
    {
      codes: ['KRW-ETH'],
      timeframe: '1d' as const,
      indicators: [
        {
          type: 'macd' as const,
          params: { fast: 12 as const, slow: 26 as const, signal_period: 9 as const },
        },
      ],
    },
  ];
  expect(client.wsStream.subscribeInfo({ indicator })).toBeDefined();
  expect(
    client.wsStream.indicator(
      Array.from({ length: 101 }, (_, i) => `KRW-${i}`),
      {
        timeframe: '5m',
        indicators: [{ type: 'rsi', params: { period: 14 } }],
      },
    ),
  ).toBeDefined();
  expect(() => client.wsStream.subscribeInfo({})).toThrow('At least one subscription type');
});

test('generated Indicator union narrows by singleton indicator', () => {
  function value(event: Indicator): string {
    if (event.indicator === 'rsi') return event.value.rsi;
    if (event.indicator === 'volume') return event.value.volume;
    return '0';
  }
  expect(
    value({ ...defaultEvent, indicator: 'rsi', params: { period: 14 }, value: { rsi: '55' } } as Indicator),
  ).toBe('55');
});
