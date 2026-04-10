
import Upbit from '@upbit-official/upbit-sdk';

const client = new Upbit({
  accessKey: 'My Access Key',
  baseURL: process.env['TEST_API_BASE_URL'] ?? 'http://127.0.0.1:4010',
});

describe('resource orderbooks', () => {
  // Mock server tests are disabled
  test.skip('list: only required params', async () => {
    const responsePromise = client.orderbooks.list({ markets: 'KRW-BTC,KRW-ETH' });
    const rawResponse = await responsePromise.asResponse();
    expect(rawResponse).toBeInstanceOf(Response);
    const response = await responsePromise;
    expect(response).not.toBeInstanceOf(Response);
    const dataAndResponse = await responsePromise.withResponse();
    expect(dataAndResponse.data).toBe(response);
    expect(dataAndResponse.response).toBe(rawResponse);
  });

  // Mock server tests are disabled
  test.skip('list: required and optional params', async () => {
    const response = await client.orderbooks.list({
      markets: 'KRW-BTC,KRW-ETH',
      count: 10,
      level: '1',
    });
  });

  // Mock server tests are disabled
  test.skip('listInstruments: only required params', async () => {
    const responsePromise = client.orderbooks.listInstruments({ markets: 'KRW-BTC,KRW-ETH' });
    const rawResponse = await responsePromise.asResponse();
    expect(rawResponse).toBeInstanceOf(Response);
    const response = await responsePromise;
    expect(response).not.toBeInstanceOf(Response);
    const dataAndResponse = await responsePromise.withResponse();
    expect(dataAndResponse.data).toBe(response);
    expect(dataAndResponse.response).toBe(rawResponse);
  });

  // Mock server tests are disabled
  test.skip('listInstruments: required and optional params', async () => {
    const response = await client.orderbooks.listInstruments({ markets: 'KRW-BTC,KRW-ETH' });
  });
});
