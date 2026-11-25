import type Upbit from '../../src';
import type { WsPublicWSClientOptions } from '../../src/resources/ws-public/ws';
import type { WsPrivateWSClientOptions } from '../../src/resources/ws-private/ws';
import type { WsInfoWSClientOptions } from '../../src/resources/ws-info/ws';
import type { WsStreamOptions } from '../../src/lib/ws';

export function heartbeatOptions(client: Upbit): void {
  const publicOptions: WsPublicWSClientOptions = { pingInterval: 100, pingTimeout: null };
  const privateOptions: WsPrivateWSClientOptions = { pingInterval: null, pingTimeout: 200 };
  const infoOptions: WsInfoWSClientOptions = { pingInterval: 100, pingTimeout: 200 };
  const streamOptions: WsStreamOptions = { pingInterval: null, pingTimeout: 200, onReady: () => {} };
  client.wsStream.ticker([], streamOptions);
  client.wsStream.myAsset(streamOptions);
  client.wsStream.indicator([], { ...streamOptions, timeframe: '5m', indicators: [] });
  client.wsStream.subscribe({ ...streamOptions, ticker: [] });
  client.wsStream.subscribePrivate({ ...streamOptions, myAsset: true });
  client.wsStream.subscribeInfo({
    ...streamOptions,
    indicator: { codes: [], timeframe: '5m', indicators: [] },
  });
  // @ts-expect-error Heartbeat intervals use milliseconds or null.
  const invalidInterval: WsPublicWSClientOptions = { pingInterval: '20' };
  // @ts-expect-error Pong timeouts use milliseconds or null.
  const invalidTimeout: WsStreamOptions = { pingTimeout: false };
  void [publicOptions, privateOptions, infoOptions, invalidInterval, invalidTimeout];
}
