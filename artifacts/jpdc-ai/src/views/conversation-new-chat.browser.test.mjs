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
const conversationTurns = ['E2E 첫 질문', 'E2E 두 번째 질문', 'E2E 세 번째 질문'];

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

async function waitUntil(description, predicate, timeoutMs = 20_000) {
  const deadline = Date.now() + timeoutMs;
  let lastValue;
  while (Date.now() < deadline) {
    lastValue = await predicate();
    if (lastValue) return lastValue;
    await delay(100);
  }
  assert.fail(`Timed out waiting for ${description}. Last result: ${JSON.stringify(lastValue)}`);
}

test('the visible new-chat tip button returns a three-turn draft to a fresh home chat', {
  timeout: 90_000,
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
    const address = viteServer.httpServer.address();
    const appUrl = `http://127.0.0.1:${address.port}/`;

    userDataDir = await mkdtemp(path.join(tmpdir(), 'jpdc-ai-browser-test-'));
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

    const browserUrl = await waitForDevTools(chrome);
    cdp = await createCdpClient(browserUrl);
    const { result: { targetId } } = await cdp.send('Target.createTarget', { url: 'about:blank' });
    const { result: { sessionId } } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
    await cdp.send('Page.enable', {}, sessionId);
    await cdp.send('Runtime.enable', {}, sessionId);
    await cdp.send('Page.setDeviceMetricsOverride', {
      width: 320,
      height: 844,
      deviceScaleFactor: 1,
      mobile: true,
    }, sessionId);
    await cdp.send('Page.navigate', { url: appUrl }, sessionId);

    await waitUntil('the initial notice', () =>
      cdp.evaluate(sessionId, "Boolean(document.querySelector('[data-testid=\"button-poc-start\"]'))"));
    await cdp.evaluate(sessionId, "document.querySelector('[data-testid=\"button-poc-start\"]').click()");
    await waitUntil('the home composer', () =>
      cdp.evaluate(sessionId, "Boolean(document.querySelector('textarea[aria-label=\"메시지 입력\"]'))"));

    await cdp.evaluate(sessionId, `(() => {
      const button = [...document.querySelectorAll('button')].find(el => el.innerText.includes('이용 안내'));
      if (!button) throw new Error('The home guide button is missing');
      button.click();
    })()`);
    await waitUntil('the updated guide overview', () =>
      cdp.evaluate(sessionId, "document.body.innerText.includes('홈 화면과 주요 메뉴')"));
    const guideOverview = await cdp.evaluate(sessionId, 'document.body.innerText');
    for (const label of ['저장목록', '브리핑', '비서마켓', '이용 매뉴얼']) {
      assert.ok(guideOverview.includes(label), `The overview should show the current ${label} location`);
    }

    const guideTitles = ['사내 지침 검색', '운영 데이터 조회', '나만의 비서 만들기', '비서 사용하기'];
    for (const title of guideTitles) {
      await cdp.evaluate(sessionId, `(() => {
        const button = [...document.querySelectorAll('button')].find(el => el.innerText.includes('다음'));
        if (!button) throw new Error('The next guide button is missing');
        button.click();
      })()`);
      await waitUntil(`the guide page "${title}"`, () =>
        cdp.evaluate(sessionId, `document.body.innerText.includes(${JSON.stringify(title)})`));
      if (title === '나만의 비서 만들기') {
        const createCallout = await cdp.evaluate(sessionId, `(() => {
          const message = [...document.querySelectorAll('div')].find(el =>
            el.children.length === 0 && el.textContent.trim() === '이 탭에서 만들기를 시작');
          if (!message) return null;
          return {
            color: getComputedStyle(message).backgroundColor,
            position: message.parentElement?.getAttribute('style'),
          };
        })()`);
        assert.equal(createCallout.color, 'rgb(22, 163, 74)');
        assert.match(createCallout.position, /^top: calc\(38% - 37\.79\d*px\);$/);
      }
      if (title === '비서 사용하기') {
        const searchCallout = await cdp.evaluate(sessionId, `(() => {
          const search = document.querySelector('[data-testid="assistant-market-search"]');
          const callout = document.querySelector('[data-testid="assistant-market-search-callout"]');
          if (!search || !callout) return null;
          const searchRect = search.getBoundingClientRect();
          const calloutRect = callout.getBoundingClientRect();
          return {
            text: callout.innerText.trim(),
            bubbleClass: callout.firstElementChild?.className ?? '',
            centerOffsetX: calloutRect.left + calloutRect.width / 2 - (searchRect.left + searchRect.width / 2),
            centerOffsetY: calloutRect.top + calloutRect.height / 2 - (searchRect.top + searchRect.height / 2),
          };
        })()`);
        assert.equal(searchCallout.text, '상단의 비서마켓에서 찾기');
        assert.ok(Math.abs(searchCallout.centerOffsetX + 113.386) < 1,
          'The fifth-page message should be shifted 3cm left of the assistant search field center');
        assert.ok(Math.abs(searchCallout.centerOffsetY) < 1,
          'The fifth-page message should remain vertically centered on the assistant search field');
        assert.ok(searchCallout.bubbleClass.includes('after:top-[-12px]'),
          'The fifth-page message arrow should point upward');
      }
    }
    await cdp.evaluate(sessionId, "window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))");
    await waitUntil('the closed guide and home composer', () =>
      cdp.evaluate(sessionId, "Boolean(document.querySelector('textarea[aria-label=\"메시지 입력\"]')) && !document.body.innerText.includes('1 / 5')"));

    const submitQuestion = async (text, home = false) => {
      const result = await cdp.evaluate(sessionId, `(() => {
        const textarea = ${home
          ? "document.querySelector('textarea[aria-label=\"메시지 입력\"]')"
          : "[...document.querySelectorAll('textarea')].find(el => el.placeholder.includes('추가 질문'))"};
        if (!textarea) return 'composer missing';
        const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
        setter.call(textarea, ${JSON.stringify(text)});
        textarea.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: ${JSON.stringify(text)} }));
        textarea.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true, cancelable: true }));
        return 'submitted';
      })()`);
      assert.equal(result, 'submitted', `Could not submit ${text}`);
      await waitUntil(`the submitted turn "${text}"`, () =>
        cdp.evaluate(sessionId, `document.body.innerText.includes(${JSON.stringify(text)})`));
      await waitUntil(`the response stop button for "${text}"`, () =>
        cdp.evaluate(sessionId, "Boolean(document.querySelector('button[aria-label=\"답변중지\"]'))"));
      await cdp.evaluate(sessionId, "document.querySelector('button[aria-label=\"답변중지\"]').click()");
      await waitUntil('the response to stop', () =>
        cdp.evaluate(sessionId, "Boolean([...document.querySelectorAll('textarea')].find(el => el.placeholder.includes('추가 질문')))"));
    };

    await submitQuestion(conversationTurns[0], true);
    await submitQuestion(conversationTurns[1]);
    await submitQuestion(conversationTurns[2]);

    const allTurnsVisible = await cdp.evaluate(sessionId, `(() => {
      const text = document.body.innerText;
      return ${JSON.stringify(conversationTurns)}.every(turn => text.includes(turn));
    })()`);
    assert.equal(allTurnsVisible, true, 'The conversation should contain all three submitted turns');

    const draftResult = await cdp.evaluate(sessionId, `(() => {
      const textarea = [...document.querySelectorAll('textarea')].find(el => el.placeholder.includes('추가 질문'));
      if (!textarea) return 'composer missing';
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
      setter.call(textarea, 'E2E 네 번째 질문 초안');
      textarea.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: 'E2E 네 번째 질문 초안' }));
      return textarea.value;
    })()`);
    assert.equal(draftResult, 'E2E 네 번째 질문 초안');

    await waitUntil('the new-conversation tip and button', () =>
      cdp.evaluate(sessionId, `(() => {
        const note = [...document.querySelectorAll('[role="note"]')].find(el => el.innerText.includes('보다 나은 성능을 위해 새 대화에서 시작하세요'));
        const button = [...(note?.querySelectorAll('button') ?? [])].find(el => el.innerText.includes('새 대화 시작'));
        return Boolean(note && button);
      })()`));

    const narrowTipLayout = await cdp.evaluate(sessionId, `(() => {
      const note = [...document.querySelectorAll('[role="note"]')].find(el => el.innerText.includes('보다 나은 성능을 위해 새 대화에서 시작하세요'));
      const button = [...note.querySelectorAll('button')].find(el => el.innerText.includes('새 대화 시작'));
      const noteRect = note.getBoundingClientRect();
      const buttonRect = button.getBoundingClientRect();
      const hitTarget = document.elementFromPoint(
        buttonRect.left + buttonRect.width / 2,
        buttonRect.top + buttonRect.height / 2,
      );
      return {
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
        documentWidth: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
        note: { left: noteRect.left, right: noteRect.right, top: noteRect.top, bottom: noteRect.bottom },
        button: { left: buttonRect.left, right: buttonRect.right, top: buttonRect.top, bottom: buttonRect.bottom },
        visible: getComputedStyle(note).visibility !== 'hidden'
          && getComputedStyle(button).visibility !== 'hidden'
          && buttonRect.width > 0 && buttonRect.height > 0,
        hitTargetIsButton: hitTarget === button || button.contains(hitTarget),
      };
    })()`);
    assert.equal(narrowTipLayout.viewportWidth, 320, 'The browser should use the compact phone viewport');
    assert.ok(
      narrowTipLayout.documentWidth <= narrowTipLayout.viewportWidth,
      `The page should not overflow horizontally on a phone: ${JSON.stringify(narrowTipLayout)}`,
    );
    assert.ok(
      narrowTipLayout.visible
        && narrowTipLayout.note.left >= 0
        && narrowTipLayout.note.right <= narrowTipLayout.viewportWidth
        && narrowTipLayout.note.top >= 0
        && narrowTipLayout.note.bottom <= narrowTipLayout.viewportHeight,
      `The complete tip should be visible within the phone viewport: ${JSON.stringify(narrowTipLayout)}`,
    );
    assert.ok(
      narrowTipLayout.button.left >= 0
        && narrowTipLayout.button.right <= narrowTipLayout.viewportWidth
        && narrowTipLayout.button.top >= 0
        && narrowTipLayout.button.bottom <= narrowTipLayout.viewportHeight
        && narrowTipLayout.hitTargetIsButton,
      `The fresh-chat button should be visible and unobstructed: ${JSON.stringify(narrowTipLayout)}`,
    );
    await cdp.send('Input.dispatchMouseEvent', {
      type: 'mouseMoved',
      x: (narrowTipLayout.button.left + narrowTipLayout.button.right) / 2,
      y: (narrowTipLayout.button.top + narrowTipLayout.button.bottom) / 2,
    }, sessionId);
    await cdp.send('Input.dispatchMouseEvent', {
      type: 'mousePressed',
      x: (narrowTipLayout.button.left + narrowTipLayout.button.right) / 2,
      y: (narrowTipLayout.button.top + narrowTipLayout.button.bottom) / 2,
      button: 'left',
      clickCount: 1,
    }, sessionId);
    await cdp.send('Input.dispatchMouseEvent', {
      type: 'mouseReleased',
      x: (narrowTipLayout.button.left + narrowTipLayout.button.right) / 2,
      y: (narrowTipLayout.button.top + narrowTipLayout.button.bottom) / 2,
      button: 'left',
      clickCount: 1,
    }, sessionId);

    const freshHome = await waitUntil('the fresh home chat', () =>
      cdp.evaluate(sessionId, `(() => {
        const composer = document.querySelector('textarea[aria-label="메시지 입력"]');
        const text = document.body.innerText;
        return composer
          && composer.value === ''
          && !text.includes('E2E 첫 질문')
          && !text.includes('E2E 두 번째 질문')
          && !text.includes('E2E 세 번째 질문')
          && !text.includes('E2E 네 번째 질문 초안')
          && !text.includes('보다 나은 성능을 위해 새 대화에서 시작하세요');
      })()`));
    assert.ok(freshHome, 'The app should return to an empty home chat without the old conversation or tip');

    await submitQuestion('E2E 첨부 첫 질문', true);
    await submitQuestion('E2E 첨부 두 번째 질문');
    await submitQuestion('E2E 첨부 세 번째 질문');

    const selectedFileCount = await cdp.evaluate(sessionId, `(() => {
      const input = document.querySelector('input[aria-label="지식 첨부 파일 선택"]');
      if (!input) throw new Error('The knowledge attachment input is missing');
      const transfer = new DataTransfer();
      transfer.items.add(new File(['browser regression attachment'], 'E2E fresh-chat attachment.txt', {
        type: 'text/plain',
      }));
      input.files = transfer.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
      return input.files.length;
    })()`);
    assert.equal(selectedFileCount, 0, 'The real file-input change handler should consume the selected file');
    await waitUntil('the selected attachment chip', () =>
      cdp.evaluate(sessionId, "document.body.innerText.includes('E2E fresh-chat attachment.txt')"));

    const attachmentTipVisible = await waitUntil('the attachment-triggered new-conversation tip and button', () =>
      cdp.evaluate(sessionId, `(() => {
        const composer = [...document.querySelectorAll('textarea')].find(el => el.placeholder.includes('추가 질문'));
        const note = [...document.querySelectorAll('[role="note"]')].find(el => el.innerText.includes('보다 나은 성능을 위해 새 대화에서 시작하세요'));
        const button = [...(note?.querySelectorAll('button') ?? [])].find(el => el.innerText.includes('새 대화 시작'));
        return Boolean(composer && composer.value === '' && note && button);
      })()`));
    assert.ok(attachmentTipVisible, 'Attaching a file after three turns should reveal the tip while the fourth question remains empty');

    await cdp.evaluate(sessionId, `(() => {
      const removeButton = document.querySelector('button[aria-label="E2E fresh-chat attachment.txt 첨부 제거"]');
      if (!removeButton) throw new Error('The attachment remove button is missing');
      removeButton.click();
    })()`);
    const tipHiddenAfterRemovingLastAttachment = await waitUntil('the tip to hide after removing the last attachment', () =>
      cdp.evaluate(sessionId, `(() => {
        const composer = [...document.querySelectorAll('textarea')].find(el => el.placeholder.includes('추가 질문'));
        const note = [...document.querySelectorAll('[role="note"]')].find(el => el.innerText.includes('보다 나은 성능을 위해 새 대화에서 시작하세요'));
        return Boolean(composer && composer.value === '' && !note
          && !document.body.innerText.includes('E2E fresh-chat attachment.txt'));
      })()`));
    assert.ok(tipHiddenAfterRemovingLastAttachment,
      'Removing the last attachment with no fourth-question text should hide the tip');

    await cdp.evaluate(sessionId, `(() => {
      const input = document.querySelector('input[aria-label="지식 첨부 파일 선택"]');
      if (!input) throw new Error('The knowledge attachment input is missing');
      const transfer = new DataTransfer();
      transfer.items.add(new File(['browser regression attachment'], 'E2E fresh-chat attachment.txt', {
        type: 'text/plain',
      }));
      input.files = transfer.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
    })()`);
    await waitUntil('the attachment tip to return after reattaching the file', () =>
      cdp.evaluate(sessionId, `(() => {
        const note = [...document.querySelectorAll('[role="note"]')].find(el => el.innerText.includes('보다 나은 성능을 위해 새 대화에서 시작하세요'));
        return Boolean(note && note.querySelector('button') && document.body.innerText.includes('E2E fresh-chat attachment.txt'));
      })()`));

    await cdp.evaluate(sessionId, `(() => {
      document.activeElement?.blur();
      document.body.focus();
    })()`);
    let attachmentTipButtonFocused = false;
    for (let tabCount = 0; tabCount < 100 && !attachmentTipButtonFocused; tabCount += 1) {
      await cdp.send('Input.dispatchKeyEvent', {
        type: 'rawKeyDown',
        key: 'Tab',
        code: 'Tab',
        windowsVirtualKeyCode: 9,
      }, sessionId);
      await cdp.send('Input.dispatchKeyEvent', {
        type: 'keyUp',
        key: 'Tab',
        code: 'Tab',
        windowsVirtualKeyCode: 9,
      }, sessionId);
      attachmentTipButtonFocused = await cdp.evaluate(sessionId, `(() => {
        const note = [...document.querySelectorAll('[role="note"]')].find(el =>
          el.innerText.includes('보다 나은 성능을 위해 새 대화에서 시작하세요'));
        const button = [...(note?.querySelectorAll('button') ?? [])].find(el => el.innerText.includes('새 대화 시작'));
        return document.activeElement === button;
      })()`);
    }
    assert.equal(attachmentTipButtonFocused, true, 'Tab navigation should reach the fresh-chat tip button');

    await cdp.send('Input.dispatchKeyEvent', {
      type: 'keyDown',
      key: 'Enter',
      code: 'Enter',
      text: '\r',
      windowsVirtualKeyCode: 13,
    }, sessionId);
    await cdp.send('Input.dispatchKeyEvent', {
      type: 'keyUp',
      key: 'Enter',
      code: 'Enter',
      windowsVirtualKeyCode: 13,
    }, sessionId);
    const keyboardFreshHome = await waitUntil('the empty home chat after keyboard activation', () =>
      cdp.evaluate(sessionId, `(() => {
        const composer = document.querySelector('textarea[aria-label="메시지 입력"]');
        const text = document.body.innerText;
        return composer
          && composer.value === ''
          && !text.includes('E2E 첨부 첫 질문')
          && !text.includes('E2E 첨부 두 번째 질문')
          && !text.includes('E2E 첨부 세 번째 질문')
          && !text.includes('E2E fresh-chat attachment.txt')
          && !text.includes('보다 나은 성능을 위해 새 대화에서 시작하세요');
      })()`));
    assert.ok(keyboardFreshHome,
      'Enter on the keyboard-focused fresh-chat button should clear the conversation and return to an empty home composer');

    await submitQuestion('E2E 서식 첫 질문', true);
    await submitQuestion('E2E 서식 두 번째 질문');
    await submitQuestion('E2E 서식 세 번째 질문');

    const selectedTemplateCount = await cdp.evaluate(sessionId, `(() => {
      const input = document.querySelector('input[aria-label="서식 첨부 파일 선택"]');
      if (!input) throw new Error('The template attachment input is missing');
      const transfer = new DataTransfer();
      transfer.items.add(new File(['browser regression template'], 'E2E fresh-chat template.txt', {
        type: 'text/plain',
      }));
      input.files = transfer.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
      return input.files.length;
    })()`);
    assert.equal(selectedTemplateCount, 0, 'The template file-input change handler should consume the selected file');
    await waitUntil('the selected template chip', () =>
      cdp.evaluate(sessionId, "document.body.innerText.includes('E2E fresh-chat template.txt')"));

    const templateTipVisible = await waitUntil('the template-triggered new-conversation tip and button', () =>
      cdp.evaluate(sessionId, `(() => {
        const composer = [...document.querySelectorAll('textarea')].find(el => el.placeholder.includes('추가 질문'));
        const note = [...document.querySelectorAll('[role="note"]')].find(el => el.innerText.includes('보다 나은 성능을 위해 새 대화에서 시작하세요'));
        const button = [...(note?.querySelectorAll('button') ?? [])].find(el => el.innerText.includes('새 대화 시작'));
        return Boolean(composer && composer.value === '' && note && button);
      })()`));
    assert.ok(templateTipVisible, 'Selecting a template after three turns should reveal the tip without typing a fourth question');

    await cdp.evaluate(sessionId, `(() => {
      const note = [...document.querySelectorAll('[role="note"]')].find(el => el.innerText.includes('보다 나은 성능을 위해 새 대화에서 시작하세요'));
      [...note.querySelectorAll('button')].find(el => el.innerText.includes('새 대화 시작')).click();
    })()`);
    await waitUntil('the home composer after the template tip', () =>
      cdp.evaluate(sessionId, "Boolean(document.querySelector('textarea[aria-label=\"메시지 입력\"]'))"));

    const tagQuery = '2025년 3월 제주삼다수 2L 팔렛트 기준 판매량 상위 5개 알려줘';
    await submitQuestion(tagQuery, true);
    const interpretationText = await waitUntil('the detailed TAG query interpretation', () =>
      cdp.evaluate(sessionId, `(() => {
        const card = document.querySelector('[aria-label="TAG 질의 해석"]');
        return card?.innerText ?? false;
      })()`));
    assert.match(interpretationText, /2025년 3월 제주삼다수 2L 판매량/);
    assert.match(interpretationText, /팔레트 단위/);
    assert.match(interpretationText, /상위 5개/);
  } finally {
    cdp?.socket.close();
    if (chrome && chrome.exitCode === null) {
      chrome.kill('SIGTERM');
      await Promise.race([once(chrome, 'exit'), delay(3_000)]);
      if (chrome.exitCode === null) chrome.kill('SIGKILL');
    }
    await viteServer?.close();
    if (userDataDir) await rm(userDataDir, { recursive: true, force: true });
    if (originalPort === undefined) delete process.env.PORT;
    else process.env.PORT = originalPort;
    if (originalBasePath === undefined) delete process.env.BASE_PATH;
    else process.env.BASE_PATH = originalBasePath;
  }
});
