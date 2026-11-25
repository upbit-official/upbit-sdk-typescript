import { jsonParseFloat } from '@upbit-official/upbit-sdk/lib/jsonParseFloat';

describe('jsonParseFloat', () => {
  // ─── 1st pass: float precision preservation ───

  describe('float tokens → string (precision preservation)', () => {
    test('decimal float stays as string', () => {
      const result = jsonParseFloat('{"price": 123.45678901234}') as any;
      expect(result.price).toBe('123.45678901234');
      expect(typeof result.price).toBe('string');
    });

    test('scientific notation stays as string', () => {
      const result = jsonParseFloat('{"value": 1e10}') as any;
      expect(result.value).toBe('1e10');
      expect(typeof result.value).toBe('string');
    });

    test('scientific notation with E stays as string', () => {
      const result = jsonParseFloat('{"value": 1.5E3}') as any;
      expect(result.value).toBe('1.5E3');
      expect(typeof result.value).toBe('string');
    });

    test('high-precision float preserved exactly', () => {
      const result = jsonParseFloat('{"balance": 0.000000000001}') as any;
      expect(result.balance).toBe('0.000000000001');
    });
  });

  // ─── 2nd pass: string-declared fields (number → string) ───

  describe('string-declared fields: integer number → string', () => {
    test('integer 0 for balance → "0"', () => {
      const result = jsonParseFloat('{"balance": 0}') as any;
      expect(result.balance).toBe('0');
      expect(typeof result.balance).toBe('string');
    });

    test('integer for locked → string', () => {
      const result = jsonParseFloat('{"locked": 1711234567890}') as any;
      expect(result.locked).toBe('1711234567890');
      expect(typeof result.locked).toBe('string');
    });

    test('string value for string field unchanged', () => {
      const result = jsonParseFloat('{"market": "KRW-BTC"}') as any;
      expect(result.market).toBe('KRW-BTC');
    });

    test('float 0.0 for string field → string', () => {
      const result = jsonParseFloat('{"avg_buy_price": 123.456}') as any;
      expect(typeof result.avg_buy_price).toBe('string');
    });
  });

  // ─── 2nd pass: number-declared fields (string → number) ───

  describe('number-declared fields: string → number', () => {
    test('timestamp integer stays as number', () => {
      const result = jsonParseFloat('{"timestamp": 1711234567890}') as any;
      expect(result.timestamp).toBe(1711234567890);
      expect(typeof result.timestamp).toBe('number');
    });

    test('trade_timestamp integer stays as number', () => {
      const result = jsonParseFloat('{"trade_timestamp": 1711234567890}') as any;
      expect(result.trade_timestamp).toBe(1711234567890);
      expect(typeof result.trade_timestamp).toBe('number');
    });

    test('timestamp float token → coerced back to number', () => {
      const result = jsonParseFloat('{"timestamp": 123.45}') as any;
      expect(result.timestamp).toBe(123.45);
      expect(typeof result.timestamp).toBe('number');
    });

    test('count integer stays as number', () => {
      const result = jsonParseFloat('{"count": 5}') as any;
      expect(result.count).toBe(5);
      expect(typeof result.count).toBe('number');
    });

    test('trades_count stays as number', () => {
      const result = jsonParseFloat('{"trades_count": 42}') as any;
      expect(result.trades_count).toBe(42);
      expect(typeof result.trades_count).toBe('number');
    });

    test('sequential_id stays as number', () => {
      const result = jsonParseFloat('{"sequential_id": 999}') as any;
      expect(result.sequential_id).toBe(999);
      expect(typeof result.sequential_id).toBe('number');
    });

    test('decimal_precision stays as number', () => {
      const result = jsonParseFloat('{"decimal_precision": 8}') as any;
      expect(result.decimal_precision).toBe(8);
    });

    test('block_elapsed_minutes stays as number', () => {
      const result = jsonParseFloat('{"block_elapsed_minutes": 15}') as any;
      expect(result.block_elapsed_minutes).toBe(15);
    });

    test('fee_level stays as number', () => {
      const result = jsonParseFloat('{"fee_level": 2}') as any;
      expect(result.fee_level).toBe(2);
    });

    test('security_level stays as number', () => {
      const result = jsonParseFloat('{"security_level": 3}') as any;
      expect(result.security_level).toBe(3);
    });

    test('minimum_deposit_confirmations stays as number', () => {
      const result = jsonParseFloat('{"minimum_deposit_confirmations": 6}') as any;
      expect(result.minimum_deposit_confirmations).toBe(6);
    });

    test('wallet and withdrawal numbers preserve their public types in arrays and nested objects', () => {
      expect(
        jsonParseFloat(
          '[{"block_height":123,"withdraw_limit":{"fixed":1.25}},' +
            '{"block_height":"456","withdraw_limit":{"fixed":"2.5"}},' +
            '{"block_height":null,"withdraw_limit":{"fixed":null}}]',
        ),
      ).toEqual([
        { block_height: 123, withdraw_limit: { fixed: 1.25 } },
        { block_height: 456, withdraw_limit: { fixed: 2.5 } },
        { block_height: null, withdraw_limit: { fixed: null } },
      ]);
    });

    test('other price and volume tokens retain their exact sources', () => {
      expect(
        jsonParseFloat(
          '{"block_height":123,"withdraw_limit":{"fixed":1.25},' +
            '"price":1234567890.12345678901234567890,"volume":9007199254740993,"balance":1.200e-20}',
        ),
      ).toEqual({
        block_height: 123,
        withdraw_limit: { fixed: 1.25 },
        price: '1234567890.12345678901234567890',
        volume: '9007199254740993',
        balance: '1.200e-20',
      });
    });
  });

  // ─── boolean fields ───

  describe('boolean fields: unchanged', () => {
    test('true stays as boolean', () => {
      const result = jsonParseFloat('{"avg_buy_price_modified": true}') as any;
      expect(result.avg_buy_price_modified).toBe(true);
      expect(typeof result.avg_buy_price_modified).toBe('boolean');
    });

    test('false stays as boolean', () => {
      const result = jsonParseFloat('{"is_coin": false}') as any;
      expect(result.is_coin).toBe(false);
      expect(typeof result.is_coin).toBe('boolean');
    });
  });

  // ─── null handling ───

  describe('null values: unchanged', () => {
    test('null stays as null', () => {
      const result = jsonParseFloat('{"balance": null}') as any;
      expect(result.balance).toBeNull();
    });

    test('null for number field stays as null', () => {
      const result = jsonParseFloat('{"timestamp": null}') as any;
      expect(result.timestamp).toBeNull();
    });
  });

  // ─── array handling ───

  describe('arrays: each element coerced', () => {
    test('array of objects coerced', () => {
      const result = jsonParseFloat('[{"balance": 0, "locked": 100, "market": "KRW-BTC"}]') as any[];
      expect(result).toHaveLength(1);
      expect(result[0].balance).toBe('0');
      expect(result[0].locked).toBe('100');
      expect(result[0].market).toBe('KRW-BTC');
    });

    test('top-level array of ticker-like objects', () => {
      const result = jsonParseFloat(
        '[{"trade_price": 95000000.0, "timestamp": 1711234567890, "trade_volume": 0}]',
      ) as any[];
      expect(typeof result[0].trade_price).toBe('string');
      expect(typeof result[0].timestamp).toBe('number');
      expect(result[0].trade_volume).toBe('0');
      expect(typeof result[0].trade_volume).toBe('string');
    });
  });

  // ─── realistic Upbit API response shapes ───

  describe('realistic Upbit API responses', () => {
    test('account balance response (balance=0 edge case)', () => {
      const json = JSON.stringify([
        {
          currency: 'KRW',
          balance: 0,
          locked: 0,
          avg_buy_price: 0,
          avg_buy_price_modified: false,
          unit_currency: 'KRW',
        },
      ]);
      const result = jsonParseFloat(json) as any[];
      expect(result[0].balance).toBe('0');
      expect(result[0].locked).toBe('0');
      expect(result[0].avg_buy_price).toBe('0');
      expect(result[0].avg_buy_price_modified).toBe(false);
      expect(result[0].currency).toBe('KRW');
    });

    test('ticker response with mixed types', () => {
      const json =
        '{"market":"KRW-BTC","trade_price":95123456.789,"timestamp":1711234567890,"trade_timestamp":1711234567000,"change":"RISE","change_rate":0.015,"trade_volume":0.001,"acc_trade_price":0}';
      const result = jsonParseFloat(json) as any;

      // string fields
      expect(result.market).toBe('KRW-BTC');
      expect(result.trade_price).toBe('95123456.789');
      expect(result.change).toBe('RISE');
      expect(result.change_rate).toBe('0.015');
      expect(result.trade_volume).toBe('0.001');
      expect(result.acc_trade_price).toBe('0');

      // number fields
      expect(result.timestamp).toBe(1711234567890);
      expect(result.trade_timestamp).toBe(1711234567000);
    });

    test('minute candle response keeps unit as number', () => {
      const json =
        '[{"market":"KRW-BTC","opening_price":111004000.00000000,"timestamp":1787875384851,"unit":15}]';
      const result = jsonParseFloat(json) as any[];

      expect(result[0].opening_price).toBe('111004000.00000000');
      expect(result[0].timestamp).toBe(1787875384851);
      expect(typeof result[0].timestamp).toBe('number');
      expect(result[0].unit).toBe(15);
      expect(typeof result[0].unit).toBe('number');
    });

    test('orderbook response with nested timestamp', () => {
      const json =
        '{"orderbook_units":[{"ask_price":95000000.0,"bid_price":94999000.0}],"timestamp":1711234567890}';
      const result = jsonParseFloat(json) as any;
      expect(result.timestamp).toBe(1711234567890);
      expect(typeof result.timestamp).toBe('number');
      expect(result.orderbook_units[0].ask_price).toBe('95000000.0');
      expect(result.orderbook_units[0].bid_price).toBe('94999000.0');
    });

    test('order response with trades_count', () => {
      const json = '{"uuid":"abc-123","price":95000000.0,"volume":0,"trades_count":3}';
      const result = jsonParseFloat(json) as any;
      expect(result.price).toBe('95000000.0');
      expect(result.volume).toBe('0');
      expect(result.trades_count).toBe(3);
      expect(typeof result.trades_count).toBe('number');
    });
  });

  // ─── edge cases ───

  describe('edge cases', () => {
    test('empty object', () => {
      expect(jsonParseFloat('{}')).toEqual({});
    });

    test('empty array', () => {
      expect(jsonParseFloat('[]')).toEqual([]);
    });

    test('primitive string', () => {
      expect(jsonParseFloat('"hello"')).toBe('hello');
    });

    test('primitive number (top-level)', () => {
      // top-level number is not an object field, so constructType returns as-is
      const result = jsonParseFloat('42');
      expect(result).toBe(42);
    });

    test('primitive null', () => {
      expect(jsonParseFloat('null')).toBeNull();
    });

    test('nested objects are recursively coerced', () => {
      const json = '{"data": {"balance": 0}}';
      const result = jsonParseFloat(json) as any;
      expect(result.data.balance).toBe('0');
      expect(typeof result.data.balance).toBe('string');
    });

    test('deeply nested objects are recursively coerced', () => {
      const json = '{"level1": {"level2": {"balance": 0, "timestamp": 1234567890}}}';
      const result = jsonParseFloat(json) as any;
      expect(result.level1.level2.balance).toBe('0');
      expect(result.level1.level2.timestamp).toBe(1234567890);
    });

    test('nested array inside object is recursively coerced', () => {
      const json = '{"data": [{"balance": 0, "timestamp": 100}]}';
      const result = jsonParseFloat(json) as any;
      expect(result.data[0].balance).toBe('0');
      expect(result.data[0].timestamp).toBe(100);
    });
  });
});

describe('integer token precision and compatibility', () => {
  test('preserves positive and negative integer sources in nested string fields', () => {
    expect(
      jsonParseFloat(
        '[{"price":9007199254740993,"nested":{"balance":-9007199254740993},"locked":"9007199254740993"}]',
      ),
    ).toEqual([
      { price: '9007199254740993', nested: { balance: '-9007199254740993' }, locked: '9007199254740993' },
    ]);
  });

  test('number fields still return numbers, including their precision limit and negative zero', () => {
    const result = jsonParseFloat('{"timestamp":9007199254740993,"count":-0,"price":-0}') as any;
    expect(result.timestamp).toBe(Number('9007199254740993'));
    expect(Object.is(result.count, -0)).toBe(true);
    expect(result.price).toBe('-0');
  });

  test('scalar and array integers retain numbers while decimal and exponent tokens retain strings', () => {
    expect(jsonParseFloat('9007199254740993')).toBe(Number('9007199254740993'));
    expect(Object.is(jsonParseFloat('-0'), -0)).toBe(true);
    expect(jsonParseFloat('[9007199254740993,-0,1.200,-1e-10,"9007199254740993",[42]]')).toEqual([
      Number('9007199254740993'),
      -0,
      '1.200',
      '-1e-10',
      '9007199254740993',
      [42],
    ]);
  });

  test('context-free runtime retains the existing fallback', () => {
    const nativeParse = JSON.parse;
    const mock = jest.spyOn(JSON, 'parse').mockImplementation((text, reviver) =>
      nativeParse(
        text,
        reviver ?
          function (key, value) {
            return reviver.call(this, key, value);
          }
        : undefined,
      ),
    );
    try {
      expect(jsonParseFloat('{"price":9007199254740993,"volume":1.200,"timestamp":123}')).toEqual({
        price: '9007199254740992',
        volume: '1.2',
        timestamp: 123,
      });
    } finally {
      mock.mockRestore();
    }
  });
});
