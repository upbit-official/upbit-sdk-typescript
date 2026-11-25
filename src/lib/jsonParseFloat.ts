/**
 * Fields declared as `number` in the SDK response interfaces.
 * All other fields with `typeof value === 'number'` at runtime
 * are assumed to be `string`-typed and will be coerced to strings.
 */
const NUMBER_FIELDS: Set<string> = new Set([
  'timestamp',
  'tms',
  'trade_timestamp',
  'sequential_id',
  'trades_count',
  'count',
  'decimal_precision',
  'minimum_deposit_confirmations',
  'block_elapsed_minutes',
  'block_height',
  'fee_level',
  'fixed',
  'security_level',
  'unit',
]);

/**
 * Parses a JSON string with type-aware coercion.
 *
 * 1st pass (JSON.parse reviver): numeric tokens retain their original source
 * alongside the parsed number. Uses the runtime's reviver `context.source`.
 * Falls back to standard number parsing when `context.source` is unavailable.
 *
 * 2nd pass (constructType): coerces values to match SDK declared types.
 * - `string`-declared fields: `number` → `string`  (e.g. balance `0` → `"0"`)
 * - `number`-declared fields: `string` → `number`  (e.g. timestamp `"123.45"` → `123.45`)
 *
 * Integer scalars and integer array elements keep their existing number contract;
 * decimal/exponent scalars and array elements keep their existing source strings.
 */
export function jsonParseFloat(
  text: string,
  numberField?: (key: string, path: string[], root: Record<string, unknown>) => boolean,
): unknown {
  const parsed = JSON.parse(text, (key: string, value: unknown, context?: { source?: string }) => {
    if (typeof value !== 'number') return value;
    const src = context?.source;
    if (!src) return value;
    return new NumericToken(src, value);
  });
  return constructType(parsed, numberField);
}

/** Internal only: distinguish numeric wire tokens from JSON string values. */
class NumericToken {
  constructor(
    readonly source: string,
    readonly value: number,
  ) {}
}

function constructType(
  data: unknown,
  numberField?: (key: string, path: string[], root: Record<string, unknown>) => boolean,
  path: string[] = [],
  root?: Record<string, unknown>,
): unknown {
  if (data instanceof NumericToken) {
    return /[.eE]/.test(data.source) ? data.source : data.value;
  }
  if (Array.isArray(data)) {
    return data.map((item) => constructType(item, numberField, path, root));
  }

  if (data !== null && typeof data === 'object') {
    const obj = data as Record<string, unknown>;
    root ??= obj;
    const result: Record<string, unknown> = {};
    for (const key of Object.keys(obj)) {
      const value = obj[key];

      if (NUMBER_FIELDS.has(key) || numberField?.(key, path, root)) {
        // number-declared field: coerce string → number
        if (value instanceof NumericToken) {
          result[key] = value.value;
        } else if (typeof value === 'string') {
          result[key] = Number(value);
        } else {
          result[key] = value;
        }
      } else if (value instanceof NumericToken) {
        result[key] = value.source;
      } else if (typeof value === 'number') {
        // string-declared field: coerce number → string
        result[key] = String(value);
      } else {
        // recurse into nested objects and arrays
        result[key] = constructType(value, numberField, [...path, key], root);
      }
    }
    return result;
  }

  return data;
}
