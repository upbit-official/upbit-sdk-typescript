import type * as WS from 'ws';
import type Upbit from '../../src';
import { WsPublicWS } from '../../src/resources/ws-public/ws';
import { WsPrivateWS } from '../../src/resources/ws-private/ws';
import { WsInfoWS } from '../../src/resources/ws-info/ws';
import { WsPublicEmitter } from '../../src/resources/ws-public/internal-base';
import { WsPrivateEmitter } from '../../src/resources/ws-private/internal-base';
import { WsInfoEmitter } from '../../src/resources/ws-info/internal-base';

// Existing subclasses must not become property-over-accessor errors.
export class PublicSocketField extends WsPublicWS {
  override socket: WS.WebSocket;
  constructor(client: Upbit, socket: WS.WebSocket) {
    super(client);
    this.socket = socket;
  }
}
export class PrivateSocketField extends WsPrivateWS {
  override socket: WS.WebSocket;
  constructor(client: Upbit, socket: WS.WebSocket) {
    super(client);
    this.socket = socket;
  }
}
export class InfoSocketField extends WsInfoWS {
  override socket: WS.WebSocket;
  constructor(client: Upbit, socket: WS.WebSocket) {
    super(client);
    this.socket = socket;
  }
}

// sendRaw is available on Resources without becoming a new emitter obligation.
export class ExistingPublicEmitter extends WsPublicEmitter {
  send(): void {}
  close(): void {}
}
export class ExistingPrivateEmitter extends WsPrivateEmitter {
  send(): void {}
  close(): void {}
}
export class ExistingInfoEmitter extends WsInfoEmitter {
  send(): void {}
  close(): void {}
}
