// Usage: mise exec -- pnpm tsn examples/websocket-resource/ticker.ts
import Upbit from '@upbit-official/upbit-sdk';
import { WsPublicWS } from '@upbit-official/upbit-sdk/resources/ws-public/ws';

export async function main(): Promise<void> {
  const connection = new WsPublicWS(new Upbit(), undefined, { reconnect: null });
  const timer = setTimeout(() => connection.close(), 30_000);
  const stop = () => connection.close();
  process.once('SIGINT', stop);
  try {
    // send() queues while CONNECTING. DEFAULT keeps the public event types accurate.
    connection.send([
      { ticket: 'resource-ticker' },
      { type: 'ticker', codes: ['KRW-BTC'] },
      { format: 'DEFAULT' },
    ]);
    let received = 0;
    for await (const event of connection.stream()) {
      if (event.type === 'error') throw event.error;
      if (event.type !== 'message') continue;
      console.log(event.message);
      if ('error' in event.message) throw new Error('Upbit rejected the subscription');
      if (++received === 10) break;
    }
  } finally {
    clearTimeout(timer);
    process.off('SIGINT', stop);
    // Returning a Resource iterator only removes its listeners; close the socket explicitly.
    connection.close();
  }
}

if (require.main === module)
  main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
