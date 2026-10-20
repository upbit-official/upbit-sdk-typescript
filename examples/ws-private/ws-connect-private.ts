// Auto-generated example — do not edit manually.
// Connect to private WebSocket (GET /websocket/v1/private)
//
// Usage: npx tsx examples/ws-private/ws-connect-private.ts
import Upbit from '@upbit-official/upbit-sdk';

// ---------------------------------------------------------------------------
// announcement
// ---------------------------------------------------------------------------
async function wsConnectPrivateAnnouncement(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  const stream = client.wsStream.announcement({
    categories: ['wallet'],
    includeBody: true,
    format: 'DEFAULT',
  });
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

async function main(): Promise<void> {
  await wsConnectPrivateAnnouncement();
  await wsConnectPrivateMyorder();
  await wsConnectPrivateMyasset();
  await wsConnectPrivate();
}

main().catch(console.error);
