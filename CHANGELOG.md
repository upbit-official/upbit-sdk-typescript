# Changelog

## [1.2.0]
- Add WebSocket Resource reconnection, bounded send queues, `sendRaw()`, and automatic ping/pong handling (20-second interval and timeout by default).
- Keep `wsStream` as a deprecated compatibility wrapper until 2.x; preserve convenience subscriptions and automatic resubscription.
- Preserve buffered `wsStream` messages when an opened socket enters CLOSING before reporting a transport error.
- Improve handshake retries, fatal close handling, explicit shutdown, and reconnect generation checks. Notify `onReady` after the initial subscription is sent; this does not confirm server acceptance or data receipt.
- [BREAKING] Require TypeScript 5.8 or later. Return `block_height` and `withdraw_limit.fixed` as `number` instead of `string`; keep precision-sensitive prices and quantities as strings.
- Fix numeric indicator settings in SIMPLE/SIMPLE_LIST subscription responses, normalize empty authentication environment variables, and sign the query actually sent.
- Allow the five Korea-only response fields to be omitted outside Korea.
- Change the default Indonesia REST and WebSocket host to `api.upbit.co.id`; retain explicit URL overrides.
- Add Indonesia API documentation links at `docs.upbit.co.id`; keep `global-docs.upbit.com` for Singapore and Thailand.
- Refresh examples and redact sensitive debug headers.

## [1.1.0]
- Add private WebSocket announcement subscriptions
- Add WebSocket indicator subscriptions
- Add WebSocket indicator signal subscriptions

## [1.0.0]
- Add Pocket API resource (`pockets`): 7 new REST endpoints
- Add missing `unit` field to minute candle response

## [0.9.0]
- Initial release
