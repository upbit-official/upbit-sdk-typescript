// Run after scripts/build: mise exec -- node tests/package/ws-package.mjs
// Installs tarballs and exercises actual exports; no Jest source aliases are used.
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';

const sdk = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const consumer = mkdtempSync(join(sdk, '.ws-package-'));
const require = createRequire(import.meta.url);
const packageName = '@upbit-official/upbit-sdk';
const kinds = ['public', 'private', 'info'];
const command = (args, cwd = consumer) =>
  execFileSync('mise', ['exec', '--', ...args], {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    maxBuffer: 8 * 1024 * 1024,
  });
const run = (file, input, env = {}) =>
  new Promise((resolveRun, reject) => {
    const child = spawn('mise', ['exec', '--', 'node', file], {
      cwd: consumer,
      env: { ...process.env, ...env },
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    let stdout = '',
      stderr = '';
    const timeout = setTimeout(() => {
      child.kill();
      reject(new Error(`${file} timed out`));
    }, 20_000);
    child.stdout.on('data', (data) => {
      stdout += data;
    });
    child.stderr.on('data', (data) => {
      stderr += data;
    });
    child.once('error', reject);
    child.once('exit', (code) => {
      clearTimeout(timeout);
      if (code !== 0) reject(new Error(`${file}: ${code}\n${stdout}\n${stderr}`));
      else resolveRun(stdout);
    });
    child.stdin.end(input ? JSON.stringify(input) : '');
  });

let server;
try {
  const metadata = JSON.parse(readFileSync(join(sdk, 'dist/package.json'), 'utf8'));
  assert.equal(metadata.peerDependencies.ws, '^8.18.0');
  const sdkArchive = command(
    ['npm', 'pack', './dist', '--silent', '--pack-destination', consumer],
    sdk,
  ).trim();
  const wsDir = dirname(require.resolve('ws/package.json'));
  const wsArchive = command(['npm', 'pack', wsDir, '--silent', '--pack-destination', consumer], sdk).trim();
  writeFileSync(join(consumer, 'package.json'), JSON.stringify({ private: true }));
  command([
    'npm',
    'install',
    '--offline',
    '--ignore-scripts',
    '--no-audit',
    '--no-fund',
    `./${sdkArchive}`,
    `./${wsArchive}`,
  ]);
  const installed = JSON.parse(
    readFileSync(join(consumer, 'node_modules', packageName, 'package.json'), 'utf8'),
  );
  assert.deepEqual(installed.exports, metadata.exports);
  for (const file of ['client.d.ts', 'client.d.mts', 'lib/ws.d.ts', 'lib/ws.d.mts']) {
    const declarations = readFileSync(join(consumer, 'node_modules', packageName, file), 'utf8');
    assert.match(declarations, /@deprecated Will be removed in 2\.x/);
    assert.ok(declarations.includes(`${packageName}/resources/ws-public/ws`));
    assert.ok(declarations.includes(`${packageName}/resources/ws-private/ws`));
    assert.ok(declarations.includes(`${packageName}/resources/ws-info/ws`));
  }

  // Both NodeNext declaration variants and legacy Node resolution consume installed exports.
  const types = `import Upbit from '${packageName}';
import type { SimpleTicker } from '${packageName}';
${kinds
  .map((kind) => {
    const name = `Ws${kind[0].toUpperCase()}${kind.slice(1)}WS`;
    return `import { ${name}, type ${name}ClientOptions, type ${name}ReconnectOptions } from '${packageName}/resources/ws-${kind}/ws';`;
  })
  .join('\n')}
const client = new Upbit({ accessKey: 'test', secretKey: 'test' });
${kinds
  .map((kind) => {
    const name = `Ws${kind[0].toUpperCase()}${kind.slice(1)}WS`;
    return `const ${kind}Retry: ${name}ReconnectOptions = { onReconnecting: (event) => ({ parameters: event.parameters }), maxRetries: 2 };
const ${kind}Options: ${name}ClientOptions = { reconnect: ${kind}Retry, maxQueueSize: 1024, handshakeTimeout: 1000 };
const ${kind}Connection = new ${name}(client, undefined, ${kind}Options);
${kind}Connection.socket.ping();
${kind}Connection.sendRaw('PING');
${kind}Connection.close();`;
  })
  .join('\n')}
const manager = client.wsStream.ticker(['KRW-BTC']);
manager.listSubscriptions();
manager.close();
function simplePrice(ticker: SimpleTicker): string | undefined { return ticker.tp; }
void simplePrice;
`;
  for (const extension of ['mts', 'cts', 'ts']) writeFileSync(join(consumer, `types.${extension}`), types);
  const examples = [
    'websocket-resource/ticker.ts',
    'websocket-resource/reconnect.ts',
    'websocket-resource/private-subscriptions.ts',
    'websocket-resource/indicators.ts',
  ];
  for (const path of examples)
    copyFileSync(join(sdk, 'examples', path), join(consumer, path.split('/').at(-1)));
  command([
    'node',
    join(sdk, 'node_modules/typescript/bin/tsc'),
    '--noEmit',
    '--strict',
    '--skipLibCheck',
    '--target',
    'es2020',
    '--module',
    'NodeNext',
    '--moduleResolution',
    'NodeNext',
    'types.mts',
    'types.cts',
  ]);
  command([
    'node',
    join(sdk, 'node_modules/typescript/bin/tsc'),
    '--strict',
    '--skipLibCheck',
    '--esModuleInterop',
    '--target',
    'es2020',
    '--module',
    'commonjs',
    '--moduleResolution',
    'node',
    '--outDir',
    'compiled',
    'types.ts',
    ...examples.map((path) => path.split('/').at(-1)),
  ]);

  server = new WebSocketServer({ host: '127.0.0.1', port: 0 });
  await new Promise((resolveListen) => server.once('listening', resolveListen));
  const baseURL = `http://127.0.0.1:${server.address().port}`;
  const restarted = new Set();
  const observed = [];
  server.on('connection', (socket, request) => {
    const url = new URL(request.url, baseURL);
    const kind =
      url.pathname.endsWith('/private') ? 'private'
      : url.pathname.endsWith('/info') ? 'info'
      : 'public';
    observed.push({ kind, headers: request.headers });
    socket.on('message', (bytes) => {
      const fields = JSON.parse(bytes.toString());
      const ticket = fields.find((field) => 'ticket' in field)?.ticket;
      if (fields.some((field) => field.method === 'LIST_SUBSCRIPTIONS')) {
        const result =
          fields.some((field) => field.type) ?
            fields.filter((field) => field.type)
          : [{ type: kind === 'private' ? 'announcement' : 'indicator' }];
        socket.send(JSON.stringify({ method: 'LIST_SUBSCRIPTIONS', ticket, result }));
      } else if (fields.some((field) => field.type)) {
        if (ticket.includes('reconnect') && !restarted.has(ticket)) {
          restarted.add(ticket);
          socket.close(1001, 'service restart');
          return;
        }
        // Upbit sends binary JSON. Ensure decimal tokens survive package execution.
        const frame = Buffer.from(
          '{"type":"ticker","code":"KRW-BTC","trade_price":1.2300,"trade_timestamp":1700000000000}',
        );
        for (let i = 0; i < 10; i++) socket.send(frame);
      }
    });
  });

  const runtime = `
const baseURL = process.env.UPBIT_BASE_URL;
for (const kind of ['public', 'private', 'info']) {
  const name = { public: 'WsPublicWS', private: 'WsPrivateWS', info: 'WsInfoWS' }[kind];
  const path = '${packageName}/resources/ws-' + kind + '/ws';
  const module = await load(path);
  assert.equal(typeof module[name], 'function');
  assert.equal(typeof (await load(path + suffix))[name], 'function');
  const client = new Upbit({ baseURL, accessKey: 'test', secretKey: 'test', defaultHeaders: { 'X-Client': mode } });
  let restored = 0, notified = false;
  const listenerError = new Error('package reconnected listener failed');
  const errors = [];
  const connection = new module[name](client, undefined, {
    reconnect: { onReconnecting: () => {}, initialDelay: 1, maxDelay: 1, maxRetries: 2 },
    headers: { 'X-Connection': mode },
    handshakeTimeout: 1000,
  });
  assert.equal(connection.socket.constructor.name, 'WebSocket');
  const fields = [{ ticket: mode + '-' + kind + '-reconnect' }, { type: 'ticker', codes: ['KRW-BTC'] }, { format: 'DEFAULT' }];
  connection.on('error', (error) => errors.push(error));
  connection.on('reconnected', () => {
    restored++;
    connection.send(fields);
    throw listenerError;
  });
  const iterator = connection.stream();
  const closed = new Promise((resolveClose) => connection.on('close', (...args) => resolveClose(args)));
  try {
    connection.send(fields);
    for await (const event of iterator) {
      if (event.type === 'error') {
        if (event.error.cause !== listenerError) throw event.error;
        assert.equal(event.error.message, 'reconnected listener threw');
        continue;
      }
      if (event.type === 'reconnected') notified = true;
      if (event.type !== 'message') continue;
      assert.equal(event.message.trade_price, '1.2300');
      assert.equal(event.message.trade_timestamp, 1700000000000);
      break;
    }
    assert.equal(connection.socket.readyState, 1); // iterator return leaves socket open
    assert.equal(restored, 1);
    assert.equal(notified, true);
    assert.equal(errors.length, 1);
    assert.equal(errors[0].cause, listenerError);
  } finally { connection.close({ code: 1000, reason: 'package complete' }); }
  assert.deepEqual(await closed, kind === 'info' ? [1000, 'package complete'] : []);
  assert.equal(connection.socket.readyState, 3);
}
`;
  writeFileSync(
    join(consumer, 'runtime.mjs'),
    `import assert from 'node:assert/strict';\nimport Upbit from '${packageName}';\nconst mode = 'esm', suffix = '.mjs', load = (path) => import(path);\n${runtime}`,
  );
  writeFileSync(
    join(consumer, 'runtime.cjs'),
    `const assert = require('node:assert/strict');\nconst Upbit = require('${packageName}');\nconst mode = 'cjs', suffix = '.js', load = async (path) => require(path);\n(async () => { ${runtime} })().catch((error) => { console.error(error); process.exitCode = 1; });`,
  );
  for (const file of ['runtime.mjs', 'runtime.cjs']) await run(file, undefined, { UPBIT_BASE_URL: baseURL });

  for (const path of examples)
    await run(`compiled/${path.split('/').at(-1).replace('.ts', '.js')}`, undefined, {
      UPBIT_BASE_URL: baseURL,
      UPBIT_ACCESS_KEY: 'test',
      UPBIT_SECRET_KEY: 'test',
    });

  // Reuse the spec repository's adapter unchanged against the installed tarball.
  copyFileSync(
    join(sdk, '../../../tests/smoke/local-sdk/typescript/ws_adapter.mjs'),
    join(consumer, 'ws_adapter.mjs'),
  );
  for (const kind of kinds) {
    const output = await run(
      'ws_adapter.mjs',
      {
        action: 'case',
        case: kind,
        base_url: baseURL,
        ticket: `smoke-${kind}`,
        query_ticket: `smoke-query-${kind}`,
        subscriptions: [
          {
            type:
              kind === 'public' ? 'ticker'
              : kind === 'private' ? 'announcement'
              : 'indicator',
            codes: ['KRW-BTC'],
          },
        ],
        timeouts: { connect: 2, send: 2, receive: 2, query: 2, close: 2 },
        message_interval: 0,
      },
      { UPBIT_SMOKE_ACCESS_KEY: 'test', UPBIT_SMOKE_SECRET_KEY: 'test' },
    );
    const result = JSON.parse(output);
    assert.equal(result.error, undefined);
    assert.equal(result.metadata.version, metadata.version);
    assert.ok(result.metadata.import_path.startsWith(join(consumer, 'node_modules')));
    assert.ok(Object.values(result.stages).every((stage) => stage === 'ok'));
    assert.equal(result.close_details.local_cleanup_confirmed, true);
  }
  if (process.env['UPBIT_WS_LIVE'] === '1') {
    const output = await run('ws_adapter.mjs', {
      action: 'case',
      case: 'public',
      base_url: 'https://api.upbit.com',
      ticket: 'package-live-public',
      query_ticket: 'unused',
      subscriptions: [{ type: 'ticker', codes: ['KRW-BTC'] }],
      timeouts: { connect: 5, send: 5, receive: 5, query: 5, close: 3 },
      message_interval: 0,
    });
    const result = JSON.parse(output);
    assert.equal(result.error, undefined);
    assert.ok(Object.values(result.stages).every((stage) => stage === 'ok' || stage === 'ok_with_warning'));
    console.log(
      'PASS live public: installed package and unchanged smoke adapter, KRW-BTC ticker and close cleanup',
    );
  }
  for (const item of observed.filter((item) => item.headers['x-client'])) {
    assert.equal(item.headers['x-client'], item.headers['x-connection']);
    if (item.kind !== 'public') assert.match(item.headers.authorization, /^Bearer /);
  }
  console.log(
    'PASS installed package: ESM/CJS exports, NodeNext/Node types, reconnect/resubscribe and listener errors, four executable examples, unchanged smoke adapter public/private/info',
  );
} finally {
  if (server) {
    for (const socket of server.clients) socket.terminate();
    await new Promise((resolveClose) => server.close(resolveClose));
  }
  rmSync(consumer, { recursive: true, force: true });
}
