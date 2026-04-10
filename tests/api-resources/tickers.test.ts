
import Upbit from '@upbit-official/upbit-sdk';

const client = new Upbit({
  accessKey: 'My Access Key',
  baseURL: process.env['TEST_API_BASE_URL'] ?? 'http://127.0.0.1:4010',
});

describe('resource tickers', () => {
  // Mock server tests are disabled
  test.skip('listByQuoteCurrencies: only required params', async () => {
    const responsePromise = client.tickers.listByQuoteCurrencies({ quote_currencies: 'KRW,BTC,USDT' });
    const rawResponse = await responsePromise.asResponse();
    expect(rawResponse).toBeInstanceOf(Response);
    const response = await responsePromise;
    expect(response).not.toBeInstanceOf(Response);
    const dataAndResponse = await responsePromise.withResponse();
    expect(dataAndResponse.data).toBe(response);
    expect(dataAndResponse.response).toBe(rawResponse);
  });

  // Mock server tests are disabled
  test.skip('listByQuoteCurrencies: required and optional params', async () => {
    const response = await client.tickers.listByQuoteCurrencies({ quote_currencies: 'KRW,BTC,USDT' });
  });

  // Mock server tests are disabled
  test.skip('listByTradingPairs: only required params', async () => {
    const responsePromise = client.tickers.listByTradingPairs({ markets: 'KRW-BTC,KRW-ETH' });
    const rawResponse = await responsePromise.asResponse();
    expect(rawResponse).toBeInstanceOf(Response);
    const response = await responsePromise;
    expect(response).not.toBeInstanceOf(Response);
    const dataAndResponse = await responsePromise.withResponse();
    expect(dataAndResponse.data).toBe(response);
    expect(dataAndResponse.response).toBe(rawResponse);
  });

  // Mock server tests are disabled
  test.skip('listByTradingPairs: required and optional params', async () => {
    const response = await client.tickers.listByTradingPairs({ markets: 'KRW-BTC,KRW-ETH' });
  });
});
