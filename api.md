# Accounts

Types:

- <code><a href="./src/resources/accounts.ts">AccountListResponse</a></code>

Methods:

- <code title="get /v1/accounts">client.accounts.<a href="./src/resources/accounts.ts">list</a>() -> AccountListResponse</code>

# TravelRule

Types:

- <code><a href="./src/resources/travel-rule.ts">VerificationResult</a></code>
- <code><a href="./src/resources/travel-rule.ts">TravelRuleListVaspsResponse</a></code>

Methods:

- <code title="get /v1/travel_rule/vasps">client.travelRule.<a href="./src/resources/travel-rule.ts">listVasps</a>() -> TravelRuleListVaspsResponse</code>
- <code title="post /v1/travel_rule/deposit/txid">client.travelRule.<a href="./src/resources/travel-rule.ts">verifyDepositByTxid</a>({ ...params }) -> VerificationResult</code>
- <code title="post /v1/travel_rule/deposit/uuid">client.travelRule.<a href="./src/resources/travel-rule.ts">verifyDepositByUuid</a>({ ...params }) -> VerificationResult</code>

# WalletStatus

Types:

- <code><a href="./src/resources/wallet-status.ts">WalletStatusListResponse</a></code>

Methods:

- <code title="get /v1/status/wallet">client.walletStatus.<a href="./src/resources/wallet-status.ts">list</a>() -> WalletStatusListResponse</code>

# APIKeys

Types:

- <code><a href="./src/resources/api-keys.ts">APIKeyListResponse</a></code>

Methods:

- <code title="get /v1/api_keys">client.apiKeys.<a href="./src/resources/api-keys.ts">list</a>() -> APIKeyListResponse</code>

# Pockets

Types:

- <code><a href="./src/resources/pockets.ts">Pocket</a></code>
- <code><a href="./src/resources/pockets.ts">PocketAPIKey</a></code>
- <code><a href="./src/resources/pockets.ts">PocketAPIKeyGroup</a></code>
- <code><a href="./src/resources/pockets.ts">PocketAPIKeyPermission</a></code>
- <code><a href="./src/resources/pockets.ts">PocketBalance</a></code>
- <code><a href="./src/resources/pockets.ts">PocketTransfer</a></code>
- <code><a href="./src/resources/pockets.ts">PocketTransferDirection</a></code>
- <code><a href="./src/resources/pockets.ts">PocketTransferState</a></code>
- <code><a href="./src/resources/pockets.ts">PocketType</a></code>
- <code><a href="./src/resources/pockets.ts">PocketListResponse</a></code>
- <code><a href="./src/resources/pockets.ts">PocketListAPIKeysResponse</a></code>
- <code><a href="./src/resources/pockets.ts">PocketListTransfersResponse</a></code>
- <code><a href="./src/resources/pockets.ts">PocketListUniversalTransfersResponse</a></code>
- <code><a href="./src/resources/pockets.ts">PocketRetrieveBalanceResponse</a></code>

Methods:

- <code title="get /v1/pockets">client.pockets.<a href="./src/resources/pockets.ts">list</a>() -> PocketListResponse</code>
- <code title="get /v1/pockets/api_keys">client.pockets.<a href="./src/resources/pockets.ts">listAPIKeys</a>({ ...params }) -> PocketListAPIKeysResponse</code>
- <code title="get /v1/pockets/transfers">client.pockets.<a href="./src/resources/pockets.ts">listTransfers</a>({ ...params }) -> PocketListTransfersResponse</code>
- <code title="get /v1/pockets/universal_transfers">client.pockets.<a href="./src/resources/pockets.ts">listUniversalTransfers</a>({ ...params }) -> PocketListUniversalTransfersResponse</code>
- <code title="get /v1/pockets/assets">client.pockets.<a href="./src/resources/pockets.ts">retrieveBalance</a>({ ...params }) -> PocketRetrieveBalanceResponse</code>
- <code title="post /v1/pockets/transfers">client.pockets.<a href="./src/resources/pockets.ts">transfer</a>({ ...params }) -> PocketTransfer</code>
- <code title="post /v1/pockets/universal_transfers">client.pockets.<a href="./src/resources/pockets.ts">universalTransfer</a>({ ...params }) -> PocketTransfer</code>

# Orders

Types:

- <code><a href="./src/resources/orders.ts">BatchCancelResult</a></code>
- <code><a href="./src/resources/orders.ts">ClosedOrderState</a></code>
- <code><a href="./src/resources/orders.ts">OpenOrderState</a></code>
- <code><a href="./src/resources/orders.ts">OrdTypeEnum</a></code>
- <code><a href="./src/resources/orders.ts">Order</a></code>
- <code><a href="./src/resources/orders.ts">SideEnum</a></code>
- <code><a href="./src/resources/orders.ts">SmpTypeEnum</a></code>
- <code><a href="./src/resources/orders.ts">TimeInForceEnum</a></code>
- <code><a href="./src/resources/orders.ts">OrderListByUuidsResponse</a></code>
- <code><a href="./src/resources/orders.ts">OrderListClosedResponse</a></code>
- <code><a href="./src/resources/orders.ts">OrderRetrieveChanceResponse</a></code>

Methods:

- <code title="post /v1/orders">client.orders.<a href="./src/resources/orders.ts">create</a>({ ...params }) -> Order</code>
- <code title="get /v1/order">client.orders.<a href="./src/resources/orders.ts">retrieve</a>({ ...params }) -> Order</code>
- <code title="delete /v1/order">client.orders.<a href="./src/resources/orders.ts">cancel</a>({ ...params }) -> Order</code>
- <code title="post /v1/orders/cancel_and_new">client.orders.<a href="./src/resources/orders.ts">cancelAndNew</a>({ ...params }) -> Order</code>
- <code title="delete /v1/orders/uuids">client.orders.<a href="./src/resources/orders.ts">cancelByUuids</a>({ ...params }) -> BatchCancelResult</code>
- <code title="delete /v1/orders/open">client.orders.<a href="./src/resources/orders.ts">cancelOpen</a>({ ...params }) -> BatchCancelResult</code>
- <code title="get /v1/orders/uuids">client.orders.<a href="./src/resources/orders.ts">listByUuids</a>({ ...params }) -> OrderListByUuidsResponse</code>
- <code title="get /v1/orders/closed">client.orders.<a href="./src/resources/orders.ts">listClosed</a>({ ...params }) -> OrderListClosedResponse</code>
- <code title="get /v1/orders/open">client.orders.<a href="./src/resources/orders.ts">listOpen</a>({ ...params }) -> OrdersPageNumberPage</code>
- <code title="get /v1/orders/chance">client.orders.<a href="./src/resources/orders.ts">retrieveChance</a>({ ...params }) -> OrderRetrieveChanceResponse</code>
- <code title="post /v1/orders/test">client.orders.<a href="./src/resources/orders.ts">testCreate</a>({ ...params }) -> Order</code>

# Withdraws

Types:

- <code><a href="./src/resources/withdraws.ts">Withdraw</a></code>
- <code><a href="./src/resources/withdraws.ts">WithdrawCreateKrwWithdrawalResponse</a></code>
- <code><a href="./src/resources/withdraws.ts">WithdrawListCoinAddressesResponse</a></code>
- <code><a href="./src/resources/withdraws.ts">WithdrawRetrieveChanceResponse</a></code>

Methods:

- <code title="get /v1/withdraw">client.withdraws.<a href="./src/resources/withdraws.ts">retrieve</a>({ ...params }) -> Withdraw</code>
- <code title="get /v1/withdraws">client.withdraws.<a href="./src/resources/withdraws.ts">list</a>({ ...params }) -> WithdrawsUuidCursorIDPage</code>
- <code title="delete /v1/withdraws/coin">client.withdraws.<a href="./src/resources/withdraws.ts">cancelWithdrawal</a>({ ...params }) -> Withdraw</code>
- <code title="post /v1/withdraws/krw">client.withdraws.<a href="./src/resources/withdraws.ts">createKrwWithdrawal</a>({ ...params }) -> WithdrawCreateKrwWithdrawalResponse</code>
- <code title="post /v1/withdraws/coin">client.withdraws.<a href="./src/resources/withdraws.ts">createWithdrawal</a>({ ...params }) -> Withdraw</code>
- <code title="get /v1/withdraws/coin_addresses">client.withdraws.<a href="./src/resources/withdraws.ts">listCoinAddresses</a>() -> WithdrawListCoinAddressesResponse</code>
- <code title="get /v1/withdraws/chance">client.withdraws.<a href="./src/resources/withdraws.ts">retrieveChance</a>({ ...params }) -> WithdrawRetrieveChanceResponse</code>

# Deposits

Types:

- <code><a href="./src/resources/deposits.ts">Deposit</a></code>
- <code><a href="./src/resources/deposits.ts">DepositAddress</a></code>
- <code><a href="./src/resources/deposits.ts">DepositCreateCoinAddressResponse</a></code>
- <code><a href="./src/resources/deposits.ts">DepositListCoinAddressesResponse</a></code>
- <code><a href="./src/resources/deposits.ts">DepositRetrieveChanceResponse</a></code>

Methods:

- <code title="get /v1/deposit">client.deposits.<a href="./src/resources/deposits.ts">retrieve</a>({ ...params }) -> Deposit</code>
- <code title="get /v1/deposits">client.deposits.<a href="./src/resources/deposits.ts">list</a>({ ...params }) -> DepositsUuidCursorIDPage</code>
- <code title="post /v1/deposits/generate_coin_address">client.deposits.<a href="./src/resources/deposits.ts">createCoinAddress</a>({ ...params }) -> DepositCreateCoinAddressResponse</code>
- <code title="post /v1/deposits/krw">client.deposits.<a href="./src/resources/deposits.ts">depositKrw</a>({ ...params }) -> Deposit</code>
- <code title="get /v1/deposits/coin_addresses">client.deposits.<a href="./src/resources/deposits.ts">listCoinAddresses</a>() -> DepositListCoinAddressesResponse</code>
- <code title="get /v1/deposits/chance/coin">client.deposits.<a href="./src/resources/deposits.ts">retrieveChance</a>({ ...params }) -> DepositRetrieveChanceResponse</code>
- <code title="get /v1/deposits/coin_address">client.deposits.<a href="./src/resources/deposits.ts">retrieveCoinAddress</a>({ ...params }) -> DepositAddress</code>

# TradingPairs

Types:

- <code><a href="./src/resources/trading-pairs.ts">TradingPairListResponse</a></code>

Methods:

- <code title="get /v1/market/all">client.tradingPairs.<a href="./src/resources/trading-pairs.ts">list</a>({ ...params }) -> TradingPairListResponse</code>

# Tickers

Types:

- <code><a href="./src/resources/tickers.ts">Ticker</a></code>
- <code><a href="./src/resources/tickers.ts">TickerListByQuoteCurrenciesResponse</a></code>
- <code><a href="./src/resources/tickers.ts">TickerListByTradingPairsResponse</a></code>

Methods:

- <code title="get /v1/ticker/all">client.tickers.<a href="./src/resources/tickers.ts">listByQuoteCurrencies</a>({ ...params }) -> TickerListByQuoteCurrenciesResponse</code>
- <code title="get /v1/ticker">client.tickers.<a href="./src/resources/tickers.ts">listByTradingPairs</a>({ ...params }) -> TickerListByTradingPairsResponse</code>

# Orderbooks

Types:

- <code><a href="./src/resources/orderbooks.ts">OrderbookListResponse</a></code>
- <code><a href="./src/resources/orderbooks.ts">OrderbookListInstrumentsResponse</a></code>

Methods:

- <code title="get /v1/orderbook">client.orderbooks.<a href="./src/resources/orderbooks.ts">list</a>({ ...params }) -> OrderbookListResponse</code>
- <code title="get /v1/orderbook/instruments">client.orderbooks.<a href="./src/resources/orderbooks.ts">listInstruments</a>({ ...params }) -> OrderbookListInstrumentsResponse</code>

# Trades

Types:

- <code><a href="./src/resources/trades.ts">TradeListResponse</a></code>

Methods:

- <code title="get /v1/trades/ticks">client.trades.<a href="./src/resources/trades.ts">list</a>({ ...params }) -> TradeListResponse</code>

# Candles

Types:

- <code><a href="./src/resources/candles.ts">Candle</a></code>
- <code><a href="./src/resources/candles.ts">CandlePeriod</a></code>
- <code><a href="./src/resources/candles.ts">CandleListDaysResponse</a></code>
- <code><a href="./src/resources/candles.ts">CandleListMinutesResponse</a></code>
- <code><a href="./src/resources/candles.ts">CandleListMinutesResponse.CandleListMinutesResponseItem</a></code>
- <code><a href="./src/resources/candles.ts">CandleListMonthsResponse</a></code>
- <code><a href="./src/resources/candles.ts">CandleListSecondsResponse</a></code>
- <code><a href="./src/resources/candles.ts">CandleListWeeksResponse</a></code>
- <code><a href="./src/resources/candles.ts">CandleListYearsResponse</a></code>

Methods:

- <code title="get /v1/candles/days">client.candles.<a href="./src/resources/candles.ts">listDays</a>({ ...params }) -> CandleListDaysResponse</code>
- <code title="get /v1/candles/minutes/{unit}">client.candles.<a href="./src/resources/candles.ts">listMinutes</a>(unit, { ...params }) -> CandleListMinutesResponse</code>
- <code title="get /v1/candles/months">client.candles.<a href="./src/resources/candles.ts">listMonths</a>({ ...params }) -> CandleListMonthsResponse</code>
- <code title="get /v1/candles/seconds">client.candles.<a href="./src/resources/candles.ts">listSeconds</a>({ ...params }) -> CandleListSecondsResponse</code>
- <code title="get /v1/candles/weeks">client.candles.<a href="./src/resources/candles.ts">listWeeks</a>({ ...params }) -> CandleListWeeksResponse</code>
- <code title="get /v1/candles/years">client.candles.<a href="./src/resources/candles.ts">listYears</a>({ ...params }) -> CandleListYearsResponse</code>

# WsPublic

Types:

- <code><a href="./src/resources/ws-public/ws-public.ts">ConnectPublicClientEvent</a></code>
- <code><a href="./src/resources/ws-public/ws-public.ts">ConnectPublicServerEvent</a></code>
- <code><a href="./src/resources/ws-public/ws-public.ts">ListSubscriptionsResponse</a></code>
- <code><a href="./src/resources/ws-public/ws-public.ts">ListSubscriptionsServerResponse</a></code>
- <code><a href="./src/resources/ws-public/ws-public.ts">SimpleListSubscriptionsResponse</a></code>

- <code><a href="./src/resources/ws-public/ws-public.ts">SimpleCandle</a></code>
- <code><a href="./src/resources/ws-public/ws-public.ts">SimpleOrderbook</a></code>
- <code><a href="./src/resources/ws-public/ws-public.ts">SimplePublicServerEvent</a></code>
- <code><a href="./src/resources/ws-public/ws-public.ts">SimpleTicker</a></code>
- <code><a href="./src/resources/ws-public/ws-public.ts">SimpleTrade</a></code>

# WsPrivate

Types:

- <code><a href="./src/resources/ws-private/ws-private.ts">Announcement</a></code>
- <code><a href="./src/resources/ws-private/ws-private.ts">AnnouncementCategory</a></code>
- <code><a href="./src/resources/ws-private/ws-private.ts">AnnouncementEventType</a></code>
- <code><a href="./src/resources/ws-private/ws-private.ts">ConnectPrivateClientEvent</a></code>
- <code><a href="./src/resources/ws-private/ws-private.ts">ConnectPrivateServerEvent</a></code>

- <code><a href="./src/resources/ws-private/ws-private.ts">SimpleAnnouncement</a></code>
- <code><a href="./src/resources/ws-private/ws-private.ts">SimpleMyAsset</a></code>
- <code><a href="./src/resources/ws-private/ws-private.ts">SimpleMyOrder</a></code>
- <code><a href="./src/resources/ws-private/ws-private.ts">SimplePrivateServerEvent</a></code>

# WsInfo

Types:

- <code><a href="./src/resources/ws-info/ws-info.ts">BollingerBandsIndicator</a></code>
- <code><a href="./src/resources/ws-info/ws-info.ts">BollingerBandsIndicatorSignal</a></code>
- <code><a href="./src/resources/ws-info/ws-info.ts">Indicator</a></code>
- <code><a href="./src/resources/ws-info/ws-info.ts">IndicatorSignal</a></code>
- <code><a href="./src/resources/ws-info/ws-info.ts">IndicatorTimeframe</a></code>
- <code><a href="./src/resources/ws-info/ws-info.ts">IndicatorType</a></code>
- <code><a href="./src/resources/ws-info/ws-info.ts">MaCrossoverIndicator</a></code>
- <code><a href="./src/resources/ws-info/ws-info.ts">MaCrossoverIndicatorSignal</a></code>
- <code><a href="./src/resources/ws-info/ws-info.ts">MacdIndicator</a></code>
- <code><a href="./src/resources/ws-info/ws-info.ts">MacdIndicatorSignal</a></code>
- <code><a href="./src/resources/ws-info/ws-info.ts">MovingAverageIndicator</a></code>
- <code><a href="./src/resources/ws-info/ws-info.ts">MovingAverageIndicatorSignal</a></code>
- <code><a href="./src/resources/ws-info/ws-info.ts">RsiIndicator</a></code>
- <code><a href="./src/resources/ws-info/ws-info.ts">RsiIndicatorSignal</a></code>
- <code><a href="./src/resources/ws-info/ws-info.ts">RsiOverboughtIndicatorSignal</a></code>
- <code><a href="./src/resources/ws-info/ws-info.ts">RsiOverboughtIndicatorSignalRequest</a></code>
- <code><a href="./src/resources/ws-info/ws-info.ts">RsiOversoldIndicatorSignal</a></code>
- <code><a href="./src/resources/ws-info/ws-info.ts">RsiOversoldIndicatorSignalRequest</a></code>
- <code><a href="./src/resources/ws-info/ws-info.ts">VolumeIndicator</a></code>
- <code><a href="./src/resources/ws-info/ws-info.ts">VolumeIndicatorSignal</a></code>
- <code><a href="./src/resources/ws-info/ws-info.ts">ConnectInfoClientEvent</a></code>
- <code><a href="./src/resources/ws-info/ws-info.ts">ConnectInfoServerEvent</a></code>
- <code><a href="./src/resources/ws-info/ws-info.ts">SimpleBollingerBandsIndicator</a></code>
- <code><a href="./src/resources/ws-info/ws-info.ts">SimpleBollingerBandsIndicatorSignal</a></code>
- <code><a href="./src/resources/ws-info/ws-info.ts">SimpleInfoServerEvent</a></code>
- <code><a href="./src/resources/ws-info/ws-info.ts">SimpleMaCrossoverIndicator</a></code>
- <code><a href="./src/resources/ws-info/ws-info.ts">SimpleMaCrossoverIndicatorSignal</a></code>
- <code><a href="./src/resources/ws-info/ws-info.ts">SimpleMacdIndicator</a></code>
- <code><a href="./src/resources/ws-info/ws-info.ts">SimpleMacdIndicatorSignal</a></code>
- <code><a href="./src/resources/ws-info/ws-info.ts">SimpleMovingAverageIndicator</a></code>
- <code><a href="./src/resources/ws-info/ws-info.ts">SimpleMovingAverageIndicatorSignal</a></code>
- <code><a href="./src/resources/ws-info/ws-info.ts">SimpleRsiIndicator</a></code>
- <code><a href="./src/resources/ws-info/ws-info.ts">SimpleRsiOverboughtIndicatorSignal</a></code>
- <code><a href="./src/resources/ws-info/ws-info.ts">SimpleRsiOversoldIndicatorSignal</a></code>
- <code><a href="./src/resources/ws-info/ws-info.ts">SimpleVolumeIndicator</a></code>
- <code><a href="./src/resources/ws-info/ws-info.ts">SimpleVolumeIndicatorSignal</a></code>

The SIMPLE models are available from the package root and their resource modules:

```ts
import type { SimpleTicker, SimpleInfoServerEvent, SimpleWebSocketEvent } from '@upbit-official/upbit-sdk';
import type { SimpleMyOrder } from '@upbit-official/upbit-sdk/resources/ws-private';
import type { SimpleRsiIndicator } from '@upbit-official/upbit-sdk/resources/ws-info';
```

`SimpleWebSocketEvent` combines the generated public, private, and info SIMPLE event types. The package root also exports the compatibility aliases [`WsSimpleEvent`](./src/lib/ws.ts) and [`WsSimpleListSubscriptionsResponse`](./src/lib/ws.ts). These names retain their existing types; the model list does not change the stream event contract.
