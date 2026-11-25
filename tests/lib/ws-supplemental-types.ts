/** Consumer compilation fixtures; never executed or connected to a real transport. */
import Upbit, { type WsStreamFormat } from '../../src';
import { WsPublicWS, type WsPublicWSClientOptions } from '../../src/resources/ws-public/ws';
import { WsPrivateWS } from '../../src/resources/ws-private/ws';
import { WsInfoWS } from '../../src/resources/ws-info/ws';
import type {
  ConnectPublicClientEvent,
  ConnectPublicServerEvent,
} from '../../src/resources/ws-public/ws-public';
import type { ConnectPrivateClientEvent } from '../../src/resources/ws-private/ws-private';
import type { WsInfoServerMessage } from '../../src/resources/ws-info/internal-base';

export async function consumerContracts(client: Upbit, format: WsStreamFormat) {
  const legacyOptions: WsPublicWSClientOptions = { reconnect: null, headers: {} };
  new WsPublicWS(client, undefined, legacyOptions).on('ticker', (event) => event.trade_price);
  const legacy = new WsPublicWS(client);
  legacy.on('ticker', (event) => event.trade_price);
  legacy.once('ticker', (event: Extract<ConnectPublicServerEvent, { type: 'ticker' }>) => event.trade_price);
  (await legacy.emitted('ticker')).trade_price;
  legacy.send([{ ticket: 't' }, { format: 'SIMPLE_LIST' }]);
  const privateLegacy = new WsPrivateWS(client, undefined, null);
  new WsInfoWS(client).on('event', (message: WsInfoServerMessage) => message);
  privateLegacy.on('myOrder', (event) => event.uuid);
  privateLegacy.send([{ ticket: 't' }, { type: 'myOrder' }, { type: 'announcement' }, { type: 'myAsset' }]);
  const publicFormat: ConnectPublicClientEvent.WsFormatField = {};
  const privateFormat: ConnectPrivateClientEvent.WsFormatField = {};
  legacy.send([publicFormat]);
  privateLegacy.send([privateFormat]);
  legacy.send([{ ticket: 't' }, { format }]);
  for await (const event of legacy) {
    if (event.type === 'message' && event.message.type === 'ticker') event.message.trade_price;
  }
  for await (const event of privateLegacy) {
    if (event.type === 'message' && event.message.type === 'myOrder') event.message.uuid;
  }
  client.wsStream.ticker([], { format: 'SIMPLE' });
  client.wsStream.trade([], { format: 'JSON_LIST' });
  client.wsStream.orderbook([], { format: 'DEFAULT' });
  client.wsStream.candle([], { interval: '1m', format: 'SIMPLE_LIST' });
  client.wsStream.myOrder([], { format: 'SIMPLE' });
  client.wsStream.myAsset({ format: 'SIMPLE' });
  client.wsStream.subscribe({ ticker: [], format: 'SIMPLE_LIST' });

  for await (const event of client.wsStream.ticker([])) {
    event.trade_price;
    // @ts-expect-error DEFAULT ticker has no SIMPLE field
    event.tp;
  }
  for await (const event of client.wsStream.ticker([], { format: 'SIMPLE' })) {
    event.trade_price;
    // @ts-expect-error wsStream keeps its DEFAULT response type for SIMPLE runtime frames
    event.tp;
  }
  for await (const event of client.wsStream.trade([], { format: 'JSON_LIST' })) {
    event.trade_price;
    // @ts-expect-error wsStream keeps its DEFAULT response type for list runtime frames
    event[0];
  }
  for await (const event of client.wsStream.myOrder([], { format: 'SIMPLE_LIST' })) {
    event.uuid;
    // @ts-expect-error wsStream keeps its DEFAULT response type for SIMPLE_LIST runtime frames
    event[0];
  }
  for await (const event of client.wsStream.indicator([], {
    timeframe: '5m',
    indicators: [{ type: 'rsi', params: { period: 14 } }],
  })) {
    event.value;
  }
}
