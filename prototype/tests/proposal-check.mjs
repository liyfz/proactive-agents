import { spawn } from 'node:child_process';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';
import assert from 'node:assert/strict';

const root = resolve(new URL('..', import.meta.url).pathname);
const url = pathToFileURL(resolve(root, '../Kimi-Work-设计方案说明.html')).href;
const out = resolve(root, 'qa/v2/11-proposal-page.png');
const profile = await mkdtemp(join(tmpdir(), 'kimi-prop-'));
const chrome = spawn(
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  [
    '--headless=new',
    '--remote-debugging-pipe',
    '--no-first-run',
    '--no-default-browser-check',
    `--user-data-dir=${profile}`,
    '--window-size=1360,900',
    '--force-device-scale-factor=1.5',
    'about:blank',
  ],
  { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] },
);

let id = 0;
let buf = '';
const pending = new Map();
const errors = [];
chrome.stdio[4].setEncoding('utf8').on('data', (chunk) => {
  const parts = (buf + chunk).split('\0');
  buf = parts.pop();
  for (const line of parts) {
    if (!line) continue;
    const msg = JSON.parse(line);
    if (msg.method === 'Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails.text);
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') errors.push('console.error');
    pending.get(msg.id)?.(msg);
  }
});
const send = (method, params = {}, sessionId) =>
  new Promise((res, rej) => {
    const key = ++id;
    const t = setTimeout(() => rej(Error(method + ' timeout')), 8000);
    pending.set(key, (m) => {
      clearTimeout(t);
      pending.delete(key);
      if (m.error) rej(Error(m.error.message));
      else res(m.result);
    });
    chrome.stdio[3].write(`${JSON.stringify({ id: key, method, params, sessionId })}\0`);
  });

try {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const cmd = (m, p) => send(m, p, sessionId);
  await cmd('Runtime.enable');
  await cmd('Page.enable');
  await cmd('Page.navigate', { url });
  await sleep(600);
  const check = await cmd('Runtime.evaluate', {
    expression: `(() => {
      const imgs = [...document.querySelectorAll('img[src]')];
      const loaded = imgs.filter(i => i.complete && i.naturalWidth > 0).length;
      const slidesCount = document.querySelectorAll('[data-slide]').length;
      let clippedPins = 0;
      const stageRect = document.querySelector('.anim-stage').getBoundingClientRect();
      for (let i = 0; i < slidesCount; i++) {
        document.querySelector('[data-go="' + i + '"]')?.click();
        const pins = document.querySelectorAll('[data-slide="' + i + '"] .pin');
        for (const p of pins) {
          const r = p.getBoundingClientRect();
          if (r.left < stageRect.left || r.right > stageRect.right || r.top < stageRect.top || r.bottom > stageRect.bottom) {
            clippedPins++;
          }
        }
      }
      document.querySelector('[data-go="1"]')?.click();
      const slide1Active = document.querySelector('[data-slide="1"]')?.classList.contains('active');
      document.querySelector('[data-toggle-pins]')?.click();
      const pinsHidden = document.querySelector('[data-anim-player]')?.classList.contains('hide-pins');
      document.querySelector('[data-toggle-pins]')?.click();
      document.querySelector('[data-scn-tab="research"]')?.click();
      const researchVisible = !document.querySelector('[data-scn-pane="research"]').hidden;
      document.querySelector('[data-scn-tab="investing"]')?.click();
      document.querySelector('[data-go="5"]')?.click();
      document.querySelector('[data-anim-player]')?.scrollIntoView({ block: 'center' });
      return { totalImgs: imgs.length, loaded, slidesCount, clippedPins, slide1Active, pinsHidden, researchVisible, overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth };
    })()`,
    returnByValue: true,
  });
  const val = check.result.value;
  assert.equal(val.totalImgs, val.loaded, 'All embedded screenshots must load');
  assert.equal(val.slidesCount, 6, 'Animated storyboard must have 6 frames');
  assert.equal(val.clippedPins, 0, 'No annotation pin should clip outside the animation stage');
  assert.equal(val.slide1Active, true, 'Storyboard step button must switch slide');
  assert.equal(val.pinsHidden, true, 'Annotation pin toggle must work');
  assert.equal(val.researchVisible, true, 'Research scenario tab must toggle cleanly');
  assert.equal(val.overflow, false, 'Proposal page must not overflow horizontally');
  assert.deepEqual(errors, [], 'Zero errors on proposal page');
  await sleep(300);
  const { data } = await cmd('Page.captureScreenshot', { format: 'png' });
  await writeFile(out, Buffer.from(data, 'base64'));
  console.log('PROPOSAL PAGE VERIFIED:', val);
} finally {
  chrome.kill();
}
