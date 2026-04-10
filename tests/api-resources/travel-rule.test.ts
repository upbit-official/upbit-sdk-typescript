
import Upbit from '@upbit-official/upbit-sdk';

const client = new Upbit({
  accessKey: 'My Access Key',
  baseURL: process.env['TEST_API_BASE_URL'] ?? 'http://127.0.0.1:4010',
});

describe('resource travelRule', () => {
  // Mock server tests are disabled
  test.skip('listVasps', async () => {
    const responsePromise = client.travelRule.listVasps();
    const rawResponse = await responsePromise.asResponse();
    expect(rawResponse).toBeInstanceOf(Response);
    const response = await responsePromise;
    expect(response).not.toBeInstanceOf(Response);
    const dataAndResponse = await responsePromise.withResponse();
    expect(dataAndResponse.data).toBe(response);
    expect(dataAndResponse.response).toBe(rawResponse);
  });

  // Mock server tests are disabled
  test.skip('verifyDepositByTxid: only required params', async () => {
    const responsePromise = client.travelRule.verifyDepositByTxid({
      currency: 'ETH',
      net_type: 'ETH',
      txid: '5b871d34-fe38-4025-8f5c-9b22028f85d3',
      vasp_uuid: '8d4fe968-82b2-42e5-822f-3840a245f802',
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
  test.skip('verifyDepositByTxid: required and optional params', async () => {
    const response = await client.travelRule.verifyDepositByTxid({
      currency: 'ETH',
      net_type: 'ETH',
      txid: '5b871d34-fe38-4025-8f5c-9b22028f85d3',
      vasp_uuid: '8d4fe968-82b2-42e5-822f-3840a245f802',
    });
  });

  // Mock server tests are disabled
  test.skip('verifyDepositByUuid: only required params', async () => {
    const responsePromise = client.travelRule.verifyDepositByUuid({
      deposit_uuid: '5b871d34-fe38-4025-8f5c-9b22028f85d3',
      vasp_uuid: '8d4fe968-82b2-42e5-822f-3840a245f802',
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
  test.skip('verifyDepositByUuid: required and optional params', async () => {
    const response = await client.travelRule.verifyDepositByUuid({
      deposit_uuid: '5b871d34-fe38-4025-8f5c-9b22028f85d3',
      vasp_uuid: '8d4fe968-82b2-42e5-822f-3840a245f802',
    });
  });
});
