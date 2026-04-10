
/**
 * https://stackoverflow.com/a/2117523
 */
export let uuid4 = function () {
  const { crypto } = globalThis as any;
  if (crypto?.randomUUID) {
    uuid4 = crypto.randomUUID.bind(crypto);
    return crypto.randomUUID();
  }
  if (!crypto?.getRandomValues) {
    throw new Error('crypto.getRandomValues is not available. Please use a polyfill or a newer runtime.');
  }
  const u8 = new Uint8Array(1);
  const randomByte = () => crypto.getRandomValues(u8)[0]!;
  return '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) =>
    (+c ^ (randomByte() & (15 >> (+c / 4)))).toString(16),
  );
};
