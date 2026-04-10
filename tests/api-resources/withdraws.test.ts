
import Upbit from '@upbit-official/upbit-sdk';

const client = new Upbit({
  accessKey: 'My Access Key',
  baseURL: process.env['TEST_API_BASE_URL'] ?? 'http://127.0.0.1:4010',
});

describe('resource withdraws', () => {
  // Mock server tests are disabled
  test.skip('retrieve', async () => {
    const responsePromise = client.withdraws.retrieve();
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
      client.withdraws.retrieve(
        {
          currency: 'KRW',
          txid: '98c15999f0bdc4ae0e8a-ed35868bb0c204fe6ec29e4058a3451e-88636d1040f4baddf943274ce37cf9cc',
          uuid: '9ca023a5-851b-4fec-9f0a-48cd83c2eaae',
        },
        { path: '/_stainless_unknown_path' },
      ),
    ).rejects.toThrow(Upbit.NotFoundError);
  });

  // Mock server tests are disabled
  test.skip('list', async () => {
    const responsePromise = client.withdraws.list();
    const rawResponse = await responsePromise.asResponse();
    expect(rawResponse).toBeInstanceOf(Response);
    const response = await responsePromise;
    expect(response).not.toBeInstanceOf(Response);
    const dataAndResponse = await responsePromise.withResponse();
    expect(dataAndResponse.data).toBe(response);
    expect(dataAndResponse.response).toBe(rawResponse);
  });

  // Mock server tests are disabled
  test.skip('list: request options and params are passed correctly', async () => {
    // ensure the request options are being passed correctly by passing an invalid HTTP method in order to cause an error
    await expect(
      client.withdraws.list(
        {
          currency: 'KRW',
          from: 'from',
          limit: 100,
          order_by: 'desc',
          page: 1,
          state: 'WAITING',
          to: 'to',
          txids: ['98c15999f0bdc4ae0e8a-ed35868bb0c204fe6ec29e4058a3451e-88636d1040f4baddf943274ce37cf9cc'],
          uuids: ['9ca023a5-851b-4fec-9f0a-48cd83c2eaae'],
        },
        { path: '/_stainless_unknown_path' },
      ),
    ).rejects.toThrow(Upbit.NotFoundError);
  });

  // Mock server tests are disabled
  test.skip('cancelWithdrawal: only required params', async () => {
    const responsePromise = client.withdraws.cancelWithdrawal({
      uuid: '9ca023a5-851b-4fec-9f0a-48cd83c2eaae',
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
  test.skip('cancelWithdrawal: required and optional params', async () => {
    const response = await client.withdraws.cancelWithdrawal({
      uuid: '9ca023a5-851b-4fec-9f0a-48cd83c2eaae',
    });
  });

  // Mock server tests are disabled
  test.skip('createKrwWithdrawal: only required params', async () => {
    const responsePromise = client.withdraws.createKrwWithdrawal({
      amount: '10000',
      two_factor_type: 'naver',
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
  test.skip('createKrwWithdrawal: required and optional params', async () => {
    const response = await client.withdraws.createKrwWithdrawal({
      amount: '10000',
      two_factor_type: 'naver',
    });
  });

  // Mock server tests are disabled
  test.skip('createWithdrawal: only required params', async () => {
    const responsePromise = client.withdraws.createWithdrawal({
      address: '1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa',
      amount: '0.01',
      currency: 'BTC',
      net_type: 'BTC',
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
  test.skip('createWithdrawal: required and optional params', async () => {
    const response = await client.withdraws.createWithdrawal({
      address: '1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa',
      amount: '0.01',
      currency: 'BTC',
      net_type: 'BTC',
      secondary_address: 'secondary_address',
      transaction_type: 'default',
    });
  });

  // Mock server tests are disabled
  test.skip('listCoinAddresses', async () => {
    const responsePromise = client.withdraws.listCoinAddresses();
    const rawResponse = await responsePromise.asResponse();
    expect(rawResponse).toBeInstanceOf(Response);
    const response = await responsePromise;
    expect(response).not.toBeInstanceOf(Response);
    const dataAndResponse = await responsePromise.withResponse();
    expect(dataAndResponse.data).toBe(response);
    expect(dataAndResponse.response).toBe(rawResponse);
  });

  // Mock server tests are disabled
  test.skip('retrieveChance: only required params', async () => {
    const responsePromise = client.withdraws.retrieveChance({ currency: 'BTC', net_type: 'BTC' });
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
    const response = await client.withdraws.retrieveChance({ currency: 'BTC', net_type: 'BTC' });
  });
});
