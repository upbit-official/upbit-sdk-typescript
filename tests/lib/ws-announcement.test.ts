import type { Announcement } from '../../src/resources/ws-private/ws-private';
import { buildListSubscriptionsMessage, buildSubscriptionMessage, parseWsMessage } from '../../src/lib/ws';

const defaultEvent = {
  type: 'announcement',
  event_type: 'CREATED',
  uuid: '562593104',
  title: 'New announcement',
  category: 'trading',
  url: 'https://sg.upbit.com/service_center/notice?id=562593104',
  first_listed_at: '2026-07-14T16:36:34+08:00',
  listed_at: '2026-07-14T16:36:34+08:00',
  timestamp: 1752566400123,
  stream_type: 'REALTIME',
  body: null,
};

const simpleEvent = {
  ty: 'announcement',
  et: 'CREATED',
  uid: '562593104',
  tt: 'New announcement',
  cat: 'trading',
  url: 'https://sg.upbit.com/service_center/notice?id=562593104',
  flat: '2026-07-14T16:36:34+08:00',
  lat: '2026-07-14T16:36:34+08:00',
  tms: 1752566400123,
  st: 'REALTIME',
  bd: null,
};

describe('announcement websocket wrapper', () => {
  test.each(['DEFAULT', 'SIMPLE', 'JSON_LIST', 'SIMPLE_LIST'] as const)(
    'serializes %s as the final format object',
    (format) => {
      const message = JSON.parse(
        buildSubscriptionMessage(
          [
            { type: 'announcement', categories: ['disclosure'], include_body: true },
            { type: 'myOrder', codes: [] },
            { type: 'myAsset' },
          ],
          format,
        ),
      );
      expect(message.slice(1, -1)).toEqual([
        { type: 'announcement', categories: ['disclosure'], include_body: true },
        { type: 'myOrder', codes: [] },
        { type: 'myAsset' },
      ]);
      expect(message.at(-1)).toEqual({ format });
    },
  );

  test.each([
    ['DEFAULT', defaultEvent, false],
    ['SIMPLE', simpleEvent, false],
    ['JSON_LIST', [defaultEvent], true],
    ['SIMPLE_LIST', [simpleEvent], true],
  ])('preserves %s announcement responses', (_format, payload, isList) => {
    const normalized = parseWsMessage(JSON.stringify(payload)) as
      | typeof defaultEvent
      | (typeof defaultEvent)[];
    expect(Array.isArray(normalized)).toBe(isList);
    const event = Array.isArray(normalized) ? normalized[0] : normalized;
    expect(event).toEqual(_format.includes('SIMPLE') ? simpleEvent : defaultEvent);
  });

  test('parses SIMPLE_LIST and preserves its array shape', () => {
    expect(parseWsMessage(JSON.stringify([simpleEvent]))).toEqual([simpleEvent]);
  });

  test.each(['DEFAULT', 'SIMPLE', 'JSON_LIST', 'SIMPLE_LIST'] as const)(
    'LIST_SUBSCRIPTIONS keeps %s format',
    (format) => {
      expect(JSON.parse(buildListSubscriptionsMessage(format)).at(-1)).toEqual({ format });
    },
  );

  test.each([
    {
      method: 'LIST_SUBSCRIPTIONS',
      result: [{ type: 'announcement', categories: ['trading'], include_body: true }],
      ticket: 'ticket',
    },
    {
      mthd: 'LIST_SUBSCRIPTIONS',
      rslt: [{ ty: 'announcement', categories: ['trading'], include_body: true }],
      tckt: 'ticket',
    },
    [
      {
        mthd: 'LIST_SUBSCRIPTIONS',
        rslt: [{ ty: 'announcement', categories: ['trading'], include_body: true }],
        tckt: 'ticket',
      },
    ],
  ])('preserves LIST_SUBSCRIPTIONS responses', (payload) => {
    const normalized = parseWsMessage(JSON.stringify(payload)) as any;
    const response = Array.isArray(normalized) ? normalized[0] : normalized;
    expect(response).toEqual(Array.isArray(payload) ? payload[0] : payload);
  });

  test('generated announcement body is optional and nullable', () => {
    const withoutBody: Announcement = { type: 'announcement', stream_type: 'REALTIME' };
    const nullBody: Announcement = { type: 'announcement', body: null, stream_type: 'REALTIME' };
    expect(withoutBody.body).toBeUndefined();
    expect(nullBody.body).toBeNull();
  });
});
