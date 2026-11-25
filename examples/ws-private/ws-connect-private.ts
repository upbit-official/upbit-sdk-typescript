// Auto-generated example — do not edit manually.
// Connect to private WebSocket (GET /websocket/v1/private)
//
// Usage: npx tsx examples/ws-private/ws-connect-private.ts
// Add --list-subscriptions to run the subscription query independently.
import Upbit from '@upbit-official/upbit-sdk';

// ---------------------------------------------------------------------------
// announcement
// ---------------------------------------------------------------------------
async function wsConnectPrivateAnnouncement(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  const stream = client.wsStream.announcement({ categories: ['wallet'], includeBody: true });
  let i = 0;
  for await (const event of stream) {
    console.log(event);
    if (++i >= 10) break;
  }
  stream.close();
}

// ---------------------------------------------------------------------------
// myOrder
// ---------------------------------------------------------------------------
async function wsConnectPrivateMyorder(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  const stream = client.wsStream.myOrder(['KRW-BTC', 'KRW-ETH']);
  let i = 0;
  for await (const event of stream) {
    console.log(event);
    if (++i >= 10) break;
  }
  stream.close();
}

// ---------------------------------------------------------------------------
// myAsset
// ---------------------------------------------------------------------------
async function wsConnectPrivateMyasset(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  const stream = client.wsStream.myAsset();
  let i = 0;
  for await (const event of stream) {
    console.log(event);
    if (++i >= 10) break;
  }
  stream.close();
}

// ---------------------------------------------------------------------------
// multi-type
// ---------------------------------------------------------------------------
async function wsConnectPrivate(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  const stream = client.wsStream.subscribePrivate({
    announcement: { categories: ['wallet'], includeBody: true },
    myOrder: ['KRW-BTC', 'KRW-ETH'],
    myAsset: true,
  });
  let i = 0;
  for await (const event of stream) {
    console.log(event);
    if (++i >= 10) break;
  }
  stream.close();
}

async function wsConnectPrivateListSubscriptions(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  let resolveReady!: () => void;
  const ready = new Promise<void>((resolve) => {
    resolveReady = resolve;
  });
  const stream = client.wsStream.myOrder(['KRW-BTC', 'KRW-ETH'], { onReady: resolveReady });
  const iterator = stream[Symbol.asyncIterator]();
  const first = iterator.next();
  // Observe a failed or closed iterator while waiting, even when there are no events.
  const failure = first.then((result) => {
    if (result.done) throw new Error('WebSocket closed before the query completed');
    return new Promise<never>(() => {});
  });
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const readyTimeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('WebSocket readiness timed out')), 5000);
    });
    await Promise.race([ready, failure, readyTimeout]);
    if (timer !== undefined) clearTimeout(timer);
    console.log(await Promise.race([stream.listSubscriptions(5000), failure]));
  } finally {
    if (timer !== undefined) clearTimeout(timer);
    stream.close();
    await first.catch(() => {});
    await iterator.return(undefined);
  }
}

async function main(): Promise<void> {
  if (process.argv.includes('--list-subscriptions')) {
    await wsConnectPrivateListSubscriptions();
    return;
  }
  await wsConnectPrivateAnnouncement();
  await wsConnectPrivateMyorder();
  await wsConnectPrivateMyasset();
  await wsConnectPrivate();
}

main().catch(console.error);
