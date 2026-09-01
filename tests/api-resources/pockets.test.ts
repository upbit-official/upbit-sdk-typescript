import Upbit from '@upbit-official/upbit-sdk';

const client = new Upbit({
  accessKey: 'My Access Key',
  baseURL: process.env['TEST_API_BASE_URL'] ?? 'http://127.0.0.1:4010',
});

describe('resource pockets', () => {
  // Mock server tests are disabled
  test.skip('list', async () => {
    const responsePromise = client.pockets.list();
    const rawResponse = await responsePromise.asResponse();
    expect(rawResponse).toBeInstanceOf(Response);
    const response = await responsePromise;
    expect(response).not.toBeInstanceOf(Response);
    const dataAndResponse = await responsePromise.withResponse();
    expect(dataAndResponse.data).toBe(response);
    expect(dataAndResponse.response).toBe(rawResponse);
  });

  // Mock server tests are disabled
  test.skip('listAPIKeys', async () => {
    const responsePromise = client.pockets.listAPIKeys();
    const rawResponse = await responsePromise.asResponse();
    expect(rawResponse).toBeInstanceOf(Response);
    const response = await responsePromise;
    expect(response).not.toBeInstanceOf(Response);
    const dataAndResponse = await responsePromise.withResponse();
    expect(dataAndResponse.data).toBe(response);
    expect(dataAndResponse.response).toBe(rawResponse);
  });

  // Mock server tests are disabled
  test.skip('listAPIKeys: request options and params are passed correctly', async () => {
    // ensure the request options are being passed correctly by passing an invalid HTTP method in order to cause an error
    await expect(
      client.pockets.listAPIKeys(
        { include_expired: true, uuids: ['string'] },
        { path: '/_stainless_unknown_path' },
      ),
    ).rejects.toThrow(Upbit.NotFoundError);
  });

  // Mock server tests are disabled
  test.skip('listTransfers', async () => {
    const responsePromise = client.pockets.listTransfers();
    const rawResponse = await responsePromise.asResponse();
    expect(rawResponse).toBeInstanceOf(Response);
    const response = await responsePromise;
    expect(response).not.toBeInstanceOf(Response);
    const dataAndResponse = await responsePromise.withResponse();
    expect(dataAndResponse.data).toBe(response);
    expect(dataAndResponse.response).toBe(rawResponse);
  });

  // Mock server tests are disabled
  test.skip('listTransfers: request options and params are passed correctly', async () => {
    // ensure the request options are being passed correctly by passing an invalid HTTP method in order to cause an error
    await expect(
      client.pockets.listTransfers(
        {
          currency: 'XRP',
          direction: 'out',
          end_time: 'end_time',
          identifiers: ['string'],
          limit: 2,
          order_by: 'desc',
          start_time: 'start_time',
          states: ['processing'],
          uuids: ['string'],
        },
        { path: '/_stainless_unknown_path' },
      ),
    ).rejects.toThrow(Upbit.NotFoundError);
  });

  // Mock server tests are disabled
  test.skip('listUniversalTransfers', async () => {
    const responsePromise = client.pockets.listUniversalTransfers();
    const rawResponse = await responsePromise.asResponse();
    expect(rawResponse).toBeInstanceOf(Response);
    const response = await responsePromise;
    expect(response).not.toBeInstanceOf(Response);
    const dataAndResponse = await responsePromise.withResponse();
    expect(dataAndResponse.data).toBe(response);
    expect(dataAndResponse.response).toBe(rawResponse);
  });

  // Mock server tests are disabled
  test.skip('listUniversalTransfers: request options and params are passed correctly', async () => {
    // ensure the request options are being passed correctly by passing an invalid HTTP method in order to cause an error
    await expect(
      client.pockets.listUniversalTransfers(
        {
          currency: 'XRP',
          end_time: 'end_time',
          from: 'from',
          identifiers: ['string'],
          limit: 2,
          order_by: 'desc',
          start_time: 'start_time',
          states: ['processing'],
          to: 'to',
          uuids: ['string'],
        },
        { path: '/_stainless_unknown_path' },
      ),
    ).rejects.toThrow(Upbit.NotFoundError);
  });

  // Mock server tests are disabled
  test.skip('retrieveBalance: only required params', async () => {
    const responsePromise = client.pockets.retrieveBalance({ uuid: 'uuid' });
    const rawResponse = await responsePromise.asResponse();
    expect(rawResponse).toBeInstanceOf(Response);
    const response = await responsePromise;
    expect(response).not.toBeInstanceOf(Response);
    const dataAndResponse = await responsePromise.withResponse();
    expect(dataAndResponse.data).toBe(response);
    expect(dataAndResponse.response).toBe(rawResponse);
  });

  // Mock server tests are disabled
  test.skip('retrieveBalance: required and optional params', async () => {
    const response = await client.pockets.retrieveBalance({ uuid: 'uuid' });
  });

  // Mock server tests are disabled
  test.skip('transfer: only required params', async () => {
    const responsePromise = client.pockets.transfer({
      amount: '10.00',
      currency: 'XRP',
      to: '9ca023a5-851b-4fec-9f0a-48cd83c2eaae',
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
  test.skip('transfer: required and optional params', async () => {
    const response = await client.pockets.transfer({
      amount: '10.00',
      currency: 'XRP',
      to: '9ca023a5-851b-4fec-9f0a-48cd83c2eaae',
      identifier: 'unique_transfer_id_20260531_01',
    });
  });

  // Mock server tests are disabled
  test.skip('universalTransfer: only required params', async () => {
    const responsePromise = client.pockets.universalTransfer({
      amount: '10.00',
      currency: 'XRP',
      to: '9ca023a5-851b-4fec-9f0a-48cd83c2eaae',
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
  test.skip('universalTransfer: required and optional params', async () => {
    const response = await client.pockets.universalTransfer({
      amount: '10.00',
      currency: 'XRP',
      to: '9ca023a5-851b-4fec-9f0a-48cd83c2eaae',
      from: '9ca023a5-851b-4fec-9f0a-48cd83c2eaae',
      identifier: 'unique_transfer_id_20260531_01',
    });
  });
});
