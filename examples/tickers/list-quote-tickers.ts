// Auto-generated example — do not edit manually.
// List Tickers by Market (GET /v1/ticker/all)
//
// Usage: npx tsx examples/tickers/list-quote-tickers.ts
import Upbit from '@upbit-official/upbit-sdk';

async function listQuoteTickers(): Promise<void> {
  const client = new Upbit();
  const result = await client.tickers.listByQuoteCurrencies({
    quote_currencies: 'KRW,BTC,USDT',
  });
  console.log(result);
}

async function main(): Promise<void> {
  await listQuoteTickers();
}

main().catch(console.error);
