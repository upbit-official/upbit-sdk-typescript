/** Compatibility exports for source-derived generated SIMPLE response types. */
export type {
  SimpleCandle,
  SimpleOrderbook,
  SimplePublicServerEvent,
  SimpleTicker,
  SimpleTrade,
} from '../resources/ws-public/ws-public';
export type {
  SimpleAnnouncement,
  SimpleMyAsset,
  SimpleMyOrder,
  SimplePrivateServerEvent,
} from '../resources/ws-private/ws-private';
export type {
  SimpleBollingerBandsIndicator,
  SimpleBollingerBandsIndicatorSignal,
  SimpleInfoServerEvent,
  SimpleMaCrossoverIndicator,
  SimpleMaCrossoverIndicatorSignal,
  SimpleMacdIndicator,
  SimpleMacdIndicatorSignal,
  SimpleMovingAverageIndicator,
  SimpleMovingAverageIndicatorSignal,
  SimpleRsiIndicator,
  SimpleRsiOverboughtIndicatorSignal,
  SimpleRsiOversoldIndicatorSignal,
  SimpleVolumeIndicator,
  SimpleVolumeIndicatorSignal,
} from '../resources/ws-info/ws-info';
import type { SimplePublicServerEvent } from '../resources/ws-public/ws-public';
import type { SimplePrivateServerEvent } from '../resources/ws-private/ws-private';
import type { SimpleInfoServerEvent } from '../resources/ws-info/ws-info';
export type SimpleWebSocketEvent = SimplePublicServerEvent | SimplePrivateServerEvent | SimpleInfoServerEvent;
