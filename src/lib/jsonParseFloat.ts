/**
 * Fields declared as `number` in the SDK response interfaces.
 * All other fields with `typeof value === 'number'` at runtime
 * are assumed to be `string`-typed and will be coerced to strings.
 */
const NUMBER_FIELDS: Set<string> = new Set([
  'timestamp',
  'trade_timestamp',
  'sequential_id',
  'trades_count',
  'count',
  'decimal_precision',
  'minimum_deposit_confirmations',
  'block_elapsed_minutes',
  'fee_level',
  'security_level',
  'unit',
]);

/**
 * Parses a JSON string with type-aware coercion.
 *
 * 1st pass (JSON.parse reviver): float tokens (containing `.`, `e`, `E`) are
 * preserved as their original string representation to avoid precision loss.
 * Uses the reviver's third argument `context.source` (TypeScript 5.2+ / modern runtimes).
 * Falls back to standard number parsing when `context.source` is unavailable.
 *
 * 2nd pass (constructType): coerces values to match SDK declared types.
 * - `string`-declared fields: `number` → `string`  (e.g. balance `0` → `"0"`)
 * - `number`-declared fields: `string` → `number`  (e.g. timestamp `"123.45"` → `123.45`)
 *
 * Mirrors the behavior of Python SDK's `json.loads(parse_float=str)` + `construct_type()`.
 */
export function jsonParseFloat(text: string): unknown {
  const parsed = JSON.parse(text, (key: string, value: unknown, context?: { source?: string }) => {
    if (typeof value !== 'number') return value;
    const src = context?.source;
    if (!src) return value;
    return /[.eE]/.test(src) ? src : value;
  });
  return constructType(parsed);
}

function constructType(data: unknown): unknown {
  if (Array.isArray(data)) {
    return data.map(constructType);
  }

  if (data !== null && typeof data === 'object') {
    const obj = data as Record<string, unknown>;
    const result: Record<string, unknown> = {};
    for (const key of Object.keys(obj)) {
      const value = obj[key];

      if (NUMBER_FIELDS.has(key)) {
        // number-declared field: coerce string → number
        if (typeof value === 'string') {
          result[key] = Number(value);
        } else {
          result[key] = value;
        }
      } else if (typeof value === 'number') {
        // string-declared field: coerce number → string
        result[key] = String(value);
      } else {
        // recurse into nested objects and arrays
        result[key] = constructType(value);
      }
    }
    return result;
  }

  return data;
}
