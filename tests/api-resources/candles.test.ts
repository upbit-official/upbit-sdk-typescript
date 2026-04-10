
import Upbit from '@upbit-official/upbit-sdk';

const client = new Upbit({
  accessKey: 'My Access Key',
  baseURL: process.env['TEST_API_BASE_URL'] ?? 'http://127.0.0.1:4010',
});

describe('resource candles', () => {
  // Mock server tests are disabled
  test.skip('listDays: only required params', async () => {
    const responsePromise = client.candles.listDays({ market: 'KRW-BTC' });
    const rawResponse = await responsePromise.asResponse();
    expect(rawResponse).toBeInstanceOf(Response);
    const response = await responsePromise;
    expect(response).not.toBeInstanceOf(Response);
    const dataAndResponse = await responsePromise.withResponse();
    expect(dataAndResponse.data).toBe(response);
    expect(dataAndResponse.response).toBe(rawResponse);
  });

  // Mock server tests are disabled
  test.skip('listDays: required and optional params', async () => {
    const response = await client.candles.listDays({
      market: 'KRW-BTC',
      converting_price_unit: 'KRW',
      count: 200,
      to: '2024-01-01T00:00:00',
    });
  });

  // Mock server tests are disabled
  test.skip('listMinutes: only required params', async () => {
    const responsePromise = client.candles.listMinutes(15, { market: 'KRW-BTC' });
    const rawResponse = await responsePromise.asResponse();
    expect(rawResponse).toBeInstanceOf(Response);
    const response = await responsePromise;
    expect(response).not.toBeInstanceOf(Response);
    const dataAndResponse = await responsePromise.withResponse();
    expect(dataAndResponse.data).toBe(response);
    expect(dataAndResponse.response).toBe(rawResponse);
  });

  // Mock server tests are disabled
  test.skip('listMinutes: required and optional params', async () => {
    const response = await client.candles.listMinutes(15, {
      market: 'KRW-BTC',
      count: 200,
      to: '2024-01-01T00:00:00',
    });
  });

  // Mock server tests are disabled
  test.skip('listMonths: only required params', async () => {
    const responsePromise = client.candles.listMonths({ market: 'KRW-BTC' });
    const rawResponse = await responsePromise.asResponse();
    expect(rawResponse).toBeInstanceOf(Response);
    const response = await responsePromise;
    expect(response).not.toBeInstanceOf(Response);
    const dataAndResponse = await responsePromise.withResponse();
    expect(dataAndResponse.data).toBe(response);
    expect(dataAndResponse.response).toBe(rawResponse);
  });

  // Mock server tests are disabled
  test.skip('listMonths: required and optional params', async () => {
    const response = await client.candles.listMonths({
      market: 'KRW-BTC',
      count: 200,
      to: '2024-01-01T00:00:00',
    });
  });

  // Mock server tests are disabled
  test.skip('listSeconds: only required params', async () => {
    const responsePromise = client.candles.listSeconds({ market: 'KRW-BTC' });
    const rawResponse = await responsePromise.asResponse();
    expect(rawResponse).toBeInstanceOf(Response);
    const response = await responsePromise;
    expect(response).not.toBeInstanceOf(Response);
    const dataAndResponse = await responsePromise.withResponse();
    expect(dataAndResponse.data).toBe(response);
    expect(dataAndResponse.response).toBe(rawResponse);
  });

  // Mock server tests are disabled
  test.skip('listSeconds: required and optional params', async () => {
    const response = await client.candles.listSeconds({
      market: 'KRW-BTC',
      count: 200,
      to: '2024-01-01T00:00:00',
    });
  });

  // Mock server tests are disabled
  test.skip('listWeeks: only required params', async () => {
    const responsePromise = client.candles.listWeeks({ market: 'KRW-BTC' });
    const rawResponse = await responsePromise.asResponse();
    expect(rawResponse).toBeInstanceOf(Response);
    const response = await responsePromise;
    expect(response).not.toBeInstanceOf(Response);
    const dataAndResponse = await responsePromise.withResponse();
    expect(dataAndResponse.data).toBe(response);
    expect(dataAndResponse.response).toBe(rawResponse);
  });

  // Mock server tests are disabled
  test.skip('listWeeks: required and optional params', async () => {
    const response = await client.candles.listWeeks({
      market: 'KRW-BTC',
      count: 200,
      to: '2024-01-01T00:00:00',
    });
  });

  // Mock server tests are disabled
  test.skip('listYears: only required params', async () => {
    const responsePromise = client.candles.listYears({ market: 'KRW-BTC' });
    const rawResponse = await responsePromise.asResponse();
    expect(rawResponse).toBeInstanceOf(Response);
    const response = await responsePromise;
    expect(response).not.toBeInstanceOf(Response);
    const dataAndResponse = await responsePromise.withResponse();
    expect(dataAndResponse.data).toBe(response);
    expect(dataAndResponse.response).toBe(rawResponse);
  });

  // Mock server tests are disabled
  test.skip('listYears: required and optional params', async () => {
    const response = await client.candles.listYears({
      market: 'KRW-BTC',
      count: 200,
      to: '2024-01-01T00:00:00',
    });
  });
});
