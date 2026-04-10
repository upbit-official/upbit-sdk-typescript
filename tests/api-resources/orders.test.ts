
import Upbit from '@upbit-official/upbit-sdk';

const client = new Upbit({
  accessKey: 'My Access Key',
  baseURL: process.env['TEST_API_BASE_URL'] ?? 'http://127.0.0.1:4010',
});

describe('resource orders', () => {
  // Mock server tests are disabled
  test.skip('create: only required params', async () => {
    const responsePromise = client.orders.create({
      market: 'KRW-BTC',
      ord_type: 'limit',
      side: 'bid',
    });
    const rawResponse = await responsePromise.asResponse();
    expect(rawResponse).toBeInstanceOf(Response);
    const response = await responsePromise;
    expect(response).not.toBeInstanceOf(Response);
    const dataAndResponse = await responsePromise.withResponse();
    expect(dataAndResponse.data).toBe(response);
    expect(dataAndResponse.response).toBe(rawResponse);
  });

  // Mock server tests are disabled
  test.skip('create: required and optional params', async () => {
    const response = await client.orders.create({
      market: 'KRW-BTC',
      ord_type: 'limit',
      side: 'bid',
      identifier: '9ca023a5-851b-4fec-9f0a-48cd83c2eaae',
      price: '14000000',
      smp_type: 'cancel_maker',
      time_in_force: 'fok',
      volume: '1',
    });
  });

  // Mock server tests are disabled
  test.skip('retrieve', async () => {
    const responsePromise = client.orders.retrieve();
    const rawResponse = await responsePromise.asResponse();
    expect(rawResponse).toBeInstanceOf(Response);
    const response = await responsePromise;
    expect(response).not.toBeInstanceOf(Response);
    const dataAndResponse = await responsePromise.withResponse();
    expect(dataAndResponse.data).toBe(response);
    expect(dataAndResponse.response).toBe(rawResponse);
  });

  // Mock server tests are disabled
  test.skip('retrieve: request options and params are passed correctly', async () => {
    // ensure the request options are being passed correctly by passing an invalid HTTP method in order to cause an error
    await expect(
      client.orders.retrieve(
        { identifier: '9ca023a5-851b-4fec-9f0a-48cd83c2eaae', uuid: '9ca023a5-851b-4fec-9f0a-48cd83c2eaae' },
        { path: '/_stainless_unknown_path' },
      ),
    ).rejects.toThrow(Upbit.NotFoundError);
  });

  // Mock server tests are disabled
  test.skip('cancel', async () => {
    const responsePromise = client.orders.cancel();
    const rawResponse = await responsePromise.asResponse();
    expect(rawResponse).toBeInstanceOf(Response);
    const response = await responsePromise;
    expect(response).not.toBeInstanceOf(Response);
    const dataAndResponse = await responsePromise.withResponse();
    expect(dataAndResponse.data).toBe(response);
    expect(dataAndResponse.response).toBe(rawResponse);
  });

  // Mock server tests are disabled
  test.skip('cancel: request options and params are passed correctly', async () => {
    // ensure the request options are being passed correctly by passing an invalid HTTP method in order to cause an error
    await expect(
      client.orders.cancel(
        { identifier: '9ca023a5-851b-4fec-9f0a-48cd83c2eaae', uuid: '9ca023a5-851b-4fec-9f0a-48cd83c2eaae' },
        { path: '/_stainless_unknown_path' },
      ),
    ).rejects.toThrow(Upbit.NotFoundError);
  });

  // Mock server tests are disabled
  test.skip('cancelAndNew: only required params', async () => {
    const responsePromise = client.orders.cancelAndNew({ new_ord_type: 'limit' });
    const rawResponse = await responsePromise.asResponse();
    expect(rawResponse).toBeInstanceOf(Response);
    const response = await responsePromise;
    expect(response).not.toBeInstanceOf(Response);
    const dataAndResponse = await responsePromise.withResponse();
    expect(dataAndResponse.data).toBe(response);
    expect(dataAndResponse.response).toBe(rawResponse);
  });

  // Mock server tests are disabled
  test.skip('cancelAndNew: required and optional params', async () => {
    const response = await client.orders.cancelAndNew({
      new_ord_type: 'limit',
      new_identifier: '9ca023a5-851b-4fec-9f0a-48cd83c2eaae',
      new_price: '100000000',
      new_smp_type: 'cancel_maker',
      new_time_in_force: 'fok',
      new_volume: 'remain_only',
      prev_order_identifier: '9ca023a5-851b-4fec-9f0a-48cd83c2eaae',
      prev_order_uuid: 'ad217e24-ed02-469c-9b30-c08dbbda6908',
    });
  });

  // Mock server tests are disabled
  test.skip('cancelByUuids', async () => {
    const responsePromise = client.orders.cancelByUuids();
    const rawResponse = await responsePromise.asResponse();
    expect(rawResponse).toBeInstanceOf(Response);
    const response = await responsePromise;
    expect(response).not.toBeInstanceOf(Response);
    const dataAndResponse = await responsePromise.withResponse();
    expect(dataAndResponse.data).toBe(response);
    expect(dataAndResponse.response).toBe(rawResponse);
  });

  // Mock server tests are disabled
  test.skip('cancelByUuids: request options and params are passed correctly', async () => {
    // ensure the request options are being passed correctly by passing an invalid HTTP method in order to cause an error
    await expect(
      client.orders.cancelByUuids(
        {
          identifiers: ['9ca023a5-851b-4fec-9f0a-48cd83c2eaae'],
          uuids: ['9ca023a5-851b-4fec-9f0a-48cd83c2eaae'],
        },
        { path: '/_stainless_unknown_path' },
      ),
    ).rejects.toThrow(Upbit.NotFoundError);
  });

  // Mock server tests are disabled
  test.skip('cancelOpen', async () => {
    const responsePromise = client.orders.cancelOpen();
    const rawResponse = await responsePromise.asResponse();
    expect(rawResponse).toBeInstanceOf(Response);
    const response = await responsePromise;
    expect(response).not.toBeInstanceOf(Response);
    const dataAndResponse = await responsePromise.withResponse();
    expect(dataAndResponse.data).toBe(response);
    expect(dataAndResponse.response).toBe(rawResponse);
  });

  // Mock server tests are disabled
  test.skip('cancelOpen: request options and params are passed correctly', async () => {
    // ensure the request options are being passed correctly by passing an invalid HTTP method in order to cause an error
    await expect(
      client.orders.cancelOpen(
        {
          cancel_side: 'bid',
          count: 300,
          excluded_pairs: 'KRW-BTC,KRW-ETH',
          order_by: 'desc',
          pairs: 'KRW-BTC,KRW-ETH',
          quote_currencies: 'KRW',
        },
        { path: '/_stainless_unknown_path' },
      ),
    ).rejects.toThrow(Upbit.NotFoundError);
  });

  // Mock server tests are disabled
  test.skip('listByUuids', async () => {
    const responsePromise = client.orders.listByUuids();
    const rawResponse = await responsePromise.asResponse();
    expect(rawResponse).toBeInstanceOf(Response);
    const response = await responsePromise;
    expect(response).not.toBeInstanceOf(Response);
    const dataAndResponse = await responsePromise.withResponse();
    expect(dataAndResponse.data).toBe(response);
    expect(dataAndResponse.response).toBe(rawResponse);
  });

  // Mock server tests are disabled
  test.skip('listByUuids: request options and params are passed correctly', async () => {
    // ensure the request options are being passed correctly by passing an invalid HTTP method in order to cause an error
    await expect(
      client.orders.listByUuids(
        {
          identifiers: ['9ca023a5-851b-4fec-9f0a-48cd83c2eaae'],
          market: 'KRW-BTC',
          order_by: 'desc',
          uuids: ['9ca023a5-851b-4fec-9f0a-48cd83c2eaae'],
        },
        { path: '/_stainless_unknown_path' },
      ),
    ).rejects.toThrow(Upbit.NotFoundError);
  });

  // Mock server tests are disabled
  test.skip('listClosed', async () => {
    const responsePromise = client.orders.listClosed();
    const rawResponse = await responsePromise.asResponse();
    expect(rawResponse).toBeInstanceOf(Response);
    const response = await responsePromise;
    expect(response).not.toBeInstanceOf(Response);
    const dataAndResponse = await responsePromise.withResponse();
    expect(dataAndResponse.data).toBe(response);
    expect(dataAndResponse.response).toBe(rawResponse);
  });

  // Mock server tests are disabled
  test.skip('listClosed: request options and params are passed correctly', async () => {
    // ensure the request options are being passed correctly by passing an invalid HTTP method in order to cause an error
    await expect(
      client.orders.listClosed(
        {
          end_time: '2024-12-09T13:56:53+09:00',
          limit: 1000,
          market: 'KRW-BTC',
          order_by: 'desc',
          start_time: '2024-12-09T13:56:53+09:00',
          state: 'done',
          states: ['done'],
        },
        { path: '/_stainless_unknown_path' },
      ),
    ).rejects.toThrow(Upbit.NotFoundError);
  });

  // Mock server tests are disabled
  test.skip('listOpen', async () => {
    const responsePromise = client.orders.listOpen();
    const rawResponse = await responsePromise.asResponse();
    expect(rawResponse).toBeInstanceOf(Response);
    const response = await responsePromise;
    expect(response).not.toBeInstanceOf(Response);
    const dataAndResponse = await responsePromise.withResponse();
    expect(dataAndResponse.data).toBe(response);
    expect(dataAndResponse.response).toBe(rawResponse);
  });

  // Mock server tests are disabled
  test.skip('listOpen: request options and params are passed correctly', async () => {
    // ensure the request options are being passed correctly by passing an invalid HTTP method in order to cause an error
    await expect(
      client.orders.listOpen(
        {
          limit: 100,
          market: 'KRW-BTC',
          order_by: 'desc',
          page: 1,
          state: 'wait',
          states: ['wait'],
        },
        { path: '/_stainless_unknown_path' },
      ),
    ).rejects.toThrow(Upbit.NotFoundError);
  });

  // Mock server tests are disabled
  test.skip('retrieveChance: only required params', async () => {
    const responsePromise = client.orders.retrieveChance({ market: 'KRW-BTC' });
    const rawResponse = await responsePromise.asResponse();
    expect(rawResponse).toBeInstanceOf(Response);
    const response = await responsePromise;
    expect(response).not.toBeInstanceOf(Response);
    const dataAndResponse = await responsePromise.withResponse();
    expect(dataAndResponse.data).toBe(response);
    expect(dataAndResponse.response).toBe(rawResponse);
  });

  // Mock server tests are disabled
  test.skip('retrieveChance: required and optional params', async () => {
    const response = await client.orders.retrieveChance({ market: 'KRW-BTC' });
  });

  // Mock server tests are disabled
  test.skip('testCreate: only required params', async () => {
    const responsePromise = client.orders.testCreate({ market: 'KRW-BTC', side: 'bid' });
    const rawResponse = await responsePromise.asResponse();
    expect(rawResponse).toBeInstanceOf(Response);
    const response = await responsePromise;
    expect(response).not.toBeInstanceOf(Response);
    const dataAndResponse = await responsePromise.withResponse();
    expect(dataAndResponse.data).toBe(response);
    expect(dataAndResponse.response).toBe(rawResponse);
  });

  // Mock server tests are disabled
  test.skip('testCreate: required and optional params', async () => {
    const response = await client.orders.testCreate({
      market: 'KRW-BTC',
      side: 'bid',
      identifier: '9ca023a5-851b-4fec-9f0a-48cd83c2eaae',
      ord_type: 'limit',
      price: '14000000',
      smp_type: 'cancel_maker',
      time_in_force: 'fok',
      volume: '1',
    });
  });
});
