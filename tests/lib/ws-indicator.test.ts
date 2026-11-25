import Upbit from '@upbit-official/upbit-sdk';
import type { Indicator } from '../../src/resources/ws-info/ws-info';
import { parseWebSocketMessage } from '../../src/internal/ws-parser';
import { jsonParseFloat } from '../../src/lib/jsonParseFloat';
import simpleListControl from './fixtures/ws_list_subscriptions_simple.json';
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

test.each([simpleListControl, [simpleListControl]])(
  'preserves numeric settings in actual SIMPLE and SIMPLE_LIST controls',
  (payload) => {
    expect(parseInfoControl(JSON.stringify(payload))).toEqual(simpleListControl);
  },
);

const defaultListControl = {
  method: 'LIST_SUBSCRIPTIONS',
  ticket: 't',
  result: [
    {
      type: 'indicator',
      indicators: [
        { type: 'rsi', params: { period: 14 } },
        { type: 'macd', params: { fast: 12, slow: 26, signal_period: 9 } },
        { type: 'ma_crossover', params: { short_period: 5, long_period: 20 } },
        { type: 'bollinger_bands', params: { period: 20, multiplier: 1.5 } },
      ],
    },
    {
      type: 'indicator_signal',
      indicators: [
        { type: 'rsi_overbought', params: { period: 14 }, event_params: { threshold: 70 } },
        { type: 'volume', event_params: { multiplier: 2 } },
      ],
    },
  ],
};

test.each([defaultListControl, [defaultListControl]])(
  'preserves numeric settings in DEFAULT and JSON_LIST controls',
  (payload) => {
    expect(parseInfoControl(JSON.stringify(payload))).toEqual(defaultListControl);
  },
);

test.each([
  '{"type":"indicator","indicator":"rsi","params":{"period":14},"value":{"rsi":9007199254740993.000}}',
  '[{"type":"indicator","indicator":"rsi","params":{"period":14},"value":{"rsi":9007199254740993.000}}]',
  '{"ty":"indicator","ind":"rsi","p":{"p":14},"v":{"rsi":9007199254740993.000}}',
  '[{"ty":"indicator","ind":"rsi","p":{"p":14},"v":{"rsi":9007199254740993.000}}]',
])('keeps computed values as exact strings across all formats', (payload) => {
  const event = parseInfoEvents(payload)[0] as unknown as Record<string, Record<string, unknown>>;
  expect((event['params'] ?? event['p'])?.['period'] ?? event['p']?.['p']).toBe(14);
  expect((event['value'] ?? event['v'])?.['rsi']).toBe('9007199254740993.000');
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
