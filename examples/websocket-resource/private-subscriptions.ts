// Usage: mise exec -- pnpm tsn examples/websocket-resource/private-subscriptions.ts
// Requires UPBIT_ACCESS_KEY and UPBIT_SECRET_KEY with private WS permissions.
import Upbit from '@upbit-official/upbit-sdk';
import { WsPrivateWS } from '@upbit-official/upbit-sdk/resources/ws-private/ws';

export async function main(): Promise<void> {
  if (!process.env['UPBIT_ACCESS_KEY'] || !process.env['UPBIT_SECRET_KEY'])
    throw new Error('Set UPBIT_ACCESS_KEY and UPBIT_SECRET_KEY');
  const connection = new WsPrivateWS(new Upbit(), undefined, { reconnect: null });
  const timer = setTimeout(() => connection.close(), 30_000);
  const stop = () => connection.close();
  process.once('SIGINT', stop);
  try {
    connection.send([
      { ticket: 'resource-private' },
      { type: 'announcement', categories: ['wallet'], include_body: true },
      { type: 'myOrder', codes: ['KRW-BTC'] },
      { type: 'myAsset' },
      { format: 'DEFAULT' },
    ]);
    // Query replies arrive in the same event stream. Match the ticket at runtime;
    // the compatibility DEFAULT event union does not include control responses.
    connection.sendRaw(
      JSON.stringify([
        { ticket: 'resource-private-query' },
        { method: 'LIST_SUBSCRIPTIONS' },
        { format: 'DEFAULT' },
      ]),
    );
    for await (const event of connection.stream()) {
      if (event.type === 'error') throw event.error;
      if (event.type !== 'message') continue;
      console.log(event.message);
      if ('error' in event.message) throw new Error('Upbit rejected the request');
      if ('ticket' in event.message && event.message.ticket === 'resource-private-query') break;
    }
  } finally {
    clearTimeout(timer);
    process.off('SIGINT', stop);
    connection.close();
  }
}

if (require.main === module)
  main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
