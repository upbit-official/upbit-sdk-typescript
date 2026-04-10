
import Upbit from '@upbit-official/upbit-sdk';

const client = new Upbit({
  accessKey: 'My Access Key',
  baseURL: process.env['TEST_API_BASE_URL'] ?? 'http://127.0.0.1:4010',
});

describe('resource walletStatus', () => {
  // Mock server tests are disabled
  test.skip('list', async () => {
    const responsePromise = client.walletStatus.list();
    const rawResponse = await responsePromise.asResponse();
    expect(rawResponse).toBeInstanceOf(Response);
    const response = await responsePromise;
    expect(response).not.toBeInstanceOf(Response);
    const dataAndResponse = await responsePromise.withResponse();
    expect(dataAndResponse.data).toBe(response);
    expect(dataAndResponse.response).toBe(rawResponse);
  });
});
