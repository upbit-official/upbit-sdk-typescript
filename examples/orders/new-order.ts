// Auto-generated example — do not edit manually.
// Create Order (POST /v1/orders)
//
// Usage: npx tsx examples/orders/new-order.ts
import Upbit from '@upbit-official/upbit-sdk';

async function newOrder(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  const result = await client.orders.create({
    market: 'KRW-BTC',
    side: 'bid',
    volume: '1',
    price: '14000000',
    ord_type: 'limit',
  });
  console.log(result);
}

async function newOrderMarketSell(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  const result = await client.orders.create({
    market: 'KRW-BTC',
    side: 'ask',
    volume: '0.001',
    ord_type: 'market',
  });
  console.log(result);
}

async function newOrderMarketBuy(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  const result = await client.orders.create({
    market: 'KRW-BTC',
    side: 'bid',
    price: '10000',
    ord_type: 'price',
  });
  console.log(result);
}

async function newOrderBestBuy(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  const result = await client.orders.create({
    market: 'KRW-BTC',
    side: 'bid',
    price: '10000',
    ord_type: 'best',
    time_in_force: 'ioc',
  });
  console.log(result);
}

async function newOrderBestSell(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  const result = await client.orders.create({
    market: 'KRW-BTC',
    side: 'ask',
    volume: '0.001',
    ord_type: 'best',
    time_in_force: 'ioc',
  });
  console.log(result);
}

async function newOrderLimitIoc(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  const result = await client.orders.create({
    market: 'KRW-BTC',
    side: 'bid',
    volume: '0.001',
    price: '10000000',
    ord_type: 'limit',
    time_in_force: 'ioc',
  });
  console.log(result);
}

async function newOrderLimitSmpReduce(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  const result = await client.orders.create({
    market: 'KRW-BTC',
    side: 'bid',
    volume: '0.001',
    price: '10000000',
    ord_type: 'limit',
    smp_type: 'reduce',
  });
  console.log(result);
}

async function main(): Promise<void> {
  await newOrder();
  await newOrderMarketSell();
  await newOrderMarketBuy();
  await newOrderBestBuy();
  await newOrderBestSell();
  await newOrderLimitIoc();
  await newOrderLimitSmpReduce();
}

main().catch(console.error);
