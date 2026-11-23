import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import test from 'node:test';
import { createServer } from 'vite';

const appRoot = fileURLToPath(new URL('../..', import.meta.url));

async function getFreePort() {
  const net = await import('node:net');
  const server = net.createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address();
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  return port;
}

function waitForDevTools(chrome, timeoutMs = 15_000) {
  return new Promise((resolve, reject) => {
    let output = '';
    const timer = setTimeout(() => reject(new Error(`Chromium DevTools did not start. Output: ${output}`)), timeoutMs);
    const onData = chunk => {
      output += chunk.toString();
      const match = output.match(/DevTools listening on (ws:\/\/\S+)/);
      if (match) {
        clearTimeout(timer);
        resolve(match[1]);
      }
    };
    chrome.stdout.on('data', onData);
    chrome.stderr.on('data', onData);
    chrome.once('error', error => {
      clearTimeout(timer);
      reject(error);
    });
    chrome.once('exit', (code, signal) => {
      clearTimeout(timer);
      reject(new Error(`Chromium exited before DevTools started (${code ?? signal}). Output: ${output}`));
    });
  });
}

async function createCdpClient(url) {
  const socket = new WebSocket(url);
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });
  let nextId = 0;
  const pending = new Map();
  socket.addEventListener('message', event => {
    const message = JSON.parse(event.data);
    if (!message.id) return;
    const request = pending.get(message.id);
    if (!request) return;
    pending.delete(message.id);
    clearTimeout(request.timer);
    if (message.error) request.reject(new Error(message.error.message));
    else request.resolve(message);
  });
  return {
    socket,
    send(method, params = {}, sessionId) {
      const id = ++nextId;
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          pending.delete(id);
          reject(new Error(`Timed out waiting for Chromium command: ${method}`));
        }, 10_000);
        pending.set(id, { resolve, reject, timer });
        socket.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
      });
    },
    async evaluate(sessionId, expression) {
      const reply = await this.send('Runtime.evaluate', {
        expression,
        returnByValue: true,
        awaitPromise: true,
      }, sessionId);
      if (reply.result.exceptionDetails) {
        throw new Error(reply.result.exceptionDetails.text ?? 'Browser evaluation failed');
      }
      return reply.result.result?.value;
    },
  };
}

async function waitUntil(description, predicate, timeoutMs = 15_000) {
  const deadline = Date.now() + timeoutMs;
  let lastValue;
  while (Date.now() < deadline) {
    lastValue = await predicate();
    if (lastValue) return lastValue;
    await delay(100);
  }
  assert.fail(`Timed out waiting for ${description}. Last result: ${JSON.stringify(lastValue)}`);
}

test('palette selection updates its label and preview and keeps both colors on selection', {
  timeout: 60_000,
}, async () => {
  const chromiumPath = process.env.CHROMIUM_PATH
    ?? spawnSync('which', ['chromium'], { encoding: 'utf8' }).stdout.trim();
  assert.ok(chromiumPath, 'Chromium is required; set CHROMIUM_PATH if it is not on PATH');

  const originalPort = process.env.PORT;
  const originalBasePath = process.env.BASE_PATH;
  const port = await getFreePort();
  process.env.PORT = String(port);
  process.env.BASE_PATH = '/';

  let viteServer;
  let chrome;
  let cdp;
  let userDataDir;
  try {
    viteServer = await createServer({
      configFile: path.join(appRoot, 'vite.config.ts'),
      logLevel: 'error',
      server: { host: '127.0.0.1', port, strictPort: true },
    });
    await viteServer.listen();

    userDataDir = await mkdtemp(path.join(tmpdir(), 'jpdc-icon-picker-browser-test-'));
    chrome = spawn(chromiumPath, [
      '--headless=new',
      '--no-sandbox',
      '--disable-gpu',
      '--disable-dev-shm-usage',
      '--remote-debugging-port=0',
      '--remote-allow-origins=*',
      `--user-data-dir=${userDataDir}`,
      '--no-first-run',
      '--no-default-browser-check',
      'about:blank',
    ], { stdio: ['ignore', 'pipe', 'pipe'] });
    cdp = await createCdpClient(await waitForDevTools(chrome));
    const { result: { targetId } } = await cdp.send('Target.createTarget', { url: 'about:blank' });
    const { result: { sessionId } } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
    await cdp.send('Page.enable', {}, sessionId);
    await cdp.send('Runtime.enable', {}, sessionId);
    await cdp.send('Page.navigate', {
      url: `http://127.0.0.1:${port}/src/components/IconPickerModal.browser-test.html`,
    }, sessionId);

    await waitUntil('the color picker', () =>
      cdp.evaluate(sessionId, "Boolean(document.querySelector('[data-testid=\"text-icon-color-label\"]'))"));

    await cdp.evaluate(sessionId, "document.querySelector('[aria-label=\"초록 배경색\"]').click()");
    const preview = await cdp.evaluate(sessionId, `(() => ({
      label: document.querySelector('[data-testid="text-icon-color-label"]').textContent,
      background: getComputedStyle(document.querySelector('[data-testid="icon-color-preview"]')).backgroundColor,
      pressed: document.querySelector('[aria-label="초록 배경색"]').getAttribute('aria-pressed'),
    }))()`);
    assert.deepEqual(preview, {
      label: '초록',
      background: 'rgb(240, 253, 244)',
      pressed: 'true',
    });

    await cdp.evaluate(sessionId, "document.querySelector('[data-testid=\"button-icon-option-home\"]').click()");
    await waitUntil('the selected icon result', () =>
      cdp.evaluate(sessionId, "Boolean(document.querySelector('#result').textContent)"));
    assert.deepEqual(JSON.parse(await cdp.evaluate(sessionId, "document.querySelector('#result').textContent")), {
      name: 'home',
      bg: '#F0FDF4',
      color: '#2F9E44',
    });

    await cdp.evaluate(sessionId, "document.querySelector('[aria-label=\"주황 배경색\"]').click()");
    await cdp.evaluate(sessionId, `(() => {
      const button = [...document.querySelectorAll('button')].find(el => el.textContent.trim() === '색상 적용');
      button.click();
    })()`);
    await waitUntil('the confirmed current icon result', async () =>
      (await cdp.evaluate(sessionId, "document.querySelector('#result').textContent"))?.includes('#E8590C'));
    assert.deepEqual(JSON.parse(await cdp.evaluate(sessionId, "document.querySelector('#result').textContent")), {
      name: 'smart_toy',
      bg: '#FFF7ED',
      color: '#E8590C',
    });
  } finally {
    cdp?.socket.close();
    if (chrome && chrome.exitCode === null) {
      const exited = once(chrome, 'exit');
      chrome.kill('SIGTERM');
      const didExit = await Promise.race([exited.then(() => true), delay(2_000).then(() => false)]);
      if (!didExit) {
        chrome.kill('SIGKILL');
        await exited;
      }
    }
    if (viteServer) await viteServer.close();
    if (userDataDir) {
      for (let attempt = 0; ; attempt++) {
        try {
          await rm(userDataDir, { recursive: true, force: true });
          break;
        } catch (error) {
          if (error.code !== 'ENOTEMPTY' || attempt >= 5) throw error;
          await delay(200);
        }
      }
    }
    if (originalPort === undefined) delete process.env.PORT;
    else process.env.PORT = originalPort;
    if (originalBasePath === undefined) delete process.env.BASE_PATH;
    else process.env.BASE_PATH = originalBasePath;
  }
});
