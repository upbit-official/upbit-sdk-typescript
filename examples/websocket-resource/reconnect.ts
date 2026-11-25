// Usage: mise exec -- pnpm tsn examples/websocket-resource/reconnect.ts
import Upbit from '@upbit-official/upbit-sdk';
import { WsPublicWS } from '@upbit-official/upbit-sdk/resources/ws-public/ws';
import type { ConnectPublicClientEvent } from '@upbit-official/upbit-sdk/resources/ws-public/ws-public';

export async function main(): Promise<void> {
  const subscription: ConnectPublicClientEvent = [
    { ticket: 'resource-reconnect' },
    { type: 'ticker', codes: ['KRW-BTC'] },
    { format: 'DEFAULT' },
  ];
  const connection = new WsPublicWS(new Upbit(), undefined, {
    reconnect: {
      maxRetries: 5,
      initialDelay: 500,
      maxDelay: 8000,
      // Runs before the backoff wait, not when the replacement socket opens.
      onReconnecting: ({ attempt, delay, closeCode }) => {
        console.log(`retry ${attempt} in ${delay}ms (close ${closeCode})`);
      },
    },
  });
  // The Resource restores the transport and unsent queue, not subscriptions already sent.
  connection.on('reconnected', () => connection.send(subscription));
  const timer = setTimeout(() => connection.close(), 30_000);
  const stop = () => connection.close();
  process.once('SIGINT', stop);
  try {
    connection.send(subscription);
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
    connection.close();
  }
}

if (require.main === module)
  main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
