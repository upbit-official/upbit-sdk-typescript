// Usage: mise exec -- pnpm tsn examples/websocket-resource/indicators.ts
// KR endpoint; requires UPBIT_ACCESS_KEY and UPBIT_SECRET_KEY with info WS permissions.
import Upbit from '@upbit-official/upbit-sdk';
import { WsInfoWS } from '@upbit-official/upbit-sdk/resources/ws-info/ws';

export async function main(): Promise<void> {
  const connection = new WsInfoWS(new Upbit(), undefined, { reconnect: null });
  const timer = setTimeout(() => connection.close(), 30_000);
  const stop = () => connection.close();
  process.once('SIGINT', stop);
  try {
    connection.send([
      { ticket: 'resource-info' },
      {
        type: 'indicator',
        codes: ['KRW-BTC'],
        timeframe: '5m',
        indicators: [{ type: 'rsi', params: { period: 14 } }],
      },
      {
        type: 'indicator_signal',
        codes: ['KRW-BTC'],
        timeframe: '5m',
        indicators: [
          { type: 'rsi', params: { period: 7 }, trigger: 'overbought', event_params: { threshold: 70 } },
        ],
      },
      { format: 'DEFAULT' },
    ]);
    let received = 0;
    for await (const event of connection.stream()) {
      if (event.type === 'error') throw event.error;
      if (event.type !== 'message') continue;
      // Calculation values retain decimal strings; indicator settings remain numbers.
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
