// Zero-dependency CDP E2E test & screenshot generator for Kimi Work Personal Agent
import { spawn } from 'node:child_process';
import { mkdtemp, writeFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';
import assert from 'node:assert/strict';

const root = resolve(new URL('..', import.meta.url).pathname);
const htmlPath = resolve(root, '../Kimi-Work-Personal-Agent.html');
const outDir = resolve(root, 'qa/v2');
await mkdir(outDir, { recursive: true });

const url = process.argv[2] || pathToFileURL(htmlPath).href;
const profile = await mkdtemp(join(tmpdir(), 'kimi-e2e6-'));
const chrome = spawn(
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  [
    '--headless=new',
    '--remote-debugging-pipe',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-background-networking',
    '--disable-extensions',
    '--disable-sync',
    `--user-data-dir=${profile}`,
    '--window-size=1440,900',
    '--force-device-scale-factor=1.5',
    'about:blank',
  ],
  { stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'] },
);

let stderrBuf = '';
chrome.stderr.on('data', (d) => {
  stderrBuf += d.toString();
});

let id = 0;
let buf = '';
let intercepted = null;
const pending = new Map();
const errors = [];

chrome.stdio[4].setEncoding('utf8').on('data', (chunk) => {
  const parts = (buf + chunk).split('\0');
  buf = parts.pop();
  for (const line of parts) {
    if (!line) continue;
    const msg = JSON.parse(line);
    if (msg.method === 'Runtime.exceptionThrown') {
      errors.push(msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text);
    }
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
      errors.push(msg.params.args.map((a) => a.value || a.description).join(' '));
    }
    if (msg.method === 'Input.dragIntercepted') {
      intercepted = msg.params.data;
    }
    pending.get(msg.id)?.(msg);
  }
});

function send(method, params = {}, sessionId) {
  const key = ++id;
  return new Promise((res, rej) => {
    const timer = setTimeout(() => {
      pending.delete(key);
      rej(Error(`${method} timed out`));
    }, 10000);
    pending.set(key, (msg) => {
      clearTimeout(timer);
      pending.delete(key);
      if (msg.error) rej(Error(`${method}: ${msg.error.message}`));
      else res(msg.result);
    });
    chrome.stdio[3].write(`${JSON.stringify({ id: key, method, params, sessionId })}\0`);
  });
}

async function waitFor(fn, label, timeout = 8000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    const v = await fn();
    if (v) return v;
    await sleep(100);
  }
  throw Error(`Timed out waiting for: ${label}`);
}

async function createPage(width = 1440, height = 900, mobile = false) {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const cmd = (m, p) => send(m, p, sessionId);
  await cmd('Runtime.enable');
  await cmd('Page.enable');
  await cmd('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: mobile ? 2 : 1.5,
    mobile,
  });
  await cmd('Page.navigate', { url });

  const evalJs = async (expr) => {
    const { result, exceptionDetails } = await cmd('Runtime.evaluate', {
      expression: expr,
      returnByValue: true,
    });
    if (exceptionDetails) {
      throw Error(exceptionDetails.exception?.description || exceptionDetails.text);
    }
    return result.value;
  };

  const exists = (sel) => evalJs(`Boolean(document.querySelector(${JSON.stringify(sel)}))`);
  const textOf = (sel) => evalJs(`document.querySelector(${JSON.stringify(sel)})?.innerText || ''`);
  const attrOf = (sel, attr) => evalJs(`document.querySelector(${JSON.stringify(sel)})?.getAttribute(${JSON.stringify(attr)})`);
  const point = (sel) =>
    waitFor(
      () =>
        evalJs(`(() => {
          const el = document.querySelector(${JSON.stringify(sel)});
          if (!el) return null;
          el.scrollIntoView({ block: 'center', inline: 'center' });
          const r = el.getBoundingClientRect();
          if (!r.width || !r.height) return null;
          return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
        })()`),
      sel,
    );

  const mouse = (type, pt, buttons = 0) =>
    cmd('Input.dispatchMouseEvent', {
      type,
      x: pt.x,
      y: pt.y,
      buttons,
      button: type === 'mouseMoved' && !buttons ? 'none' : 'left',
      clickCount: type === 'mouseMoved' ? 0 : 1,
    });

  const click = async (sel) => {
    const pt = await point(sel);
    await mouse('mouseMoved', pt);
    await mouse('mousePressed', pt, 1);
    await mouse('mouseReleased', pt);
    await sleep(320);
  };

  const capture = async (name) => {
    await sleep(220);
    const { data } = await cmd('Page.captureScreenshot', { format: 'png' });
    await writeFile(join(outDir, `${name}.png`), Buffer.from(data, 'base64'));
    console.log('Captured:', `${name}.png`);
  };

  const assertAllOrbsRound = async (label) => {
    const bad = await evalJs(`(() => {
      const issues = [];
      for (const el of document.querySelectorAll('.orb')) {
        const w = el.offsetWidth;
        const h = el.offsetHeight;
        if (w > 0 && h > 0 && Math.abs(w - h) > 1.5) {
          issues.push({ w, h, cls: el.parentElement?.className });
        }
      }
      return issues;
    })()`);
    assert.deepEqual(bad, [], `Squished orb detected at ${label}: ${JSON.stringify(bad)}`);
  };

  await waitFor(() => exists('[data-activate-agent]'), 'initial state 01 mount');
  await sleep(260);
  return { cmd, evalJs, exists, textOf, attrOf, point, mouse, click, capture, assertAllOrbsRound, targetId };
}

try {
  const page = await createPage(1440, 900, false);

  // STATE 01: Daily work (neutral sidebar, 3 independent external windows, free-floating Spatial Seam Orb!)
  assert.equal(await page.textOf('[data-phase-pill]'), '日常讨论');
  assert.equal(await page.attrOf('[data-task-id="0"]', 'data-task-status'), 'normal');
  assert.equal(await page.attrOf('[data-rail-spotlight]', 'data-rail-spotlight'), 'brief');
  assert.equal(await page.textOf('[data-auto-notes-count]'), '自动·1');
  const winCount = await page.evalJs(`document.querySelectorAll('[data-app-window]').length`);
  assert.equal(winCount, 3, 'Right desktop must render all 3 independent external app windows');
  assert.equal(await page.exists('[data-seam-orb]'), true, 'Spatial Seam Orb must float between windows in State 01');
  await page.assertAllOrbsRound('01-daily');
  await page.capture('01-daily');

  // Verify clicking formal doc in sidebar opens its dedicated preview drawer!
  await page.click('[data-open-doc="thesis"]');
  await waitFor(() => page.exists('[data-doc-detail-panel="thesis"]'), 'dedicated formal doc preview');
  await page.click('.drawer-head .icon');

  // STATE 02: Activate Agent -> Luminous highlight + Winter snowy 3D Orb + Personal context proposal
  await page.click('[data-activate-agent]');
  await waitFor(() => page.exists('[data-config-panel]'), 'state 02 config panel');
  await waitFor(() => page.exists('[data-agent-ball]'), 'floating 3D entity orb');
  assert.equal(await page.textOf('[data-phase-pill]'), '确认关注方式');
  assert.equal(await page.attrOf('[data-rail-spotlight]', 'data-rail-spotlight'), 'task0');
  assert.equal(
    await page.attrOf('[data-agent-ball] .orb', 'data-orb-theme'),
    'winter',
    'Default living orb theme must be winter',
  );
  await page.assertAllOrbsRound('02-activate-bulge');
  await page.capture('02-activate-bulge');

  // Verify switching seasonal/time Orb themes (christmas & night) keeps 1:1 round geometry
  await page.click('[data-orb-picker]');
  await waitFor(() => page.exists('[data-orb-popover]'), 'orb theme popover');
  await page.click('[data-theme-pick="christmas"]');
  assert.equal(await page.attrOf('[data-agent-ball] .orb', 'data-orb-theme'), 'christmas');
  await page.assertAllOrbsRound('orb-christmas');
  await page.click('[data-theme-pick="night"]');
  assert.equal(await page.attrOf('[data-agent-ball] .orb', 'data-orb-theme'), 'night');
  await page.assertAllOrbsRound('orb-night');
  await page.click('[data-theme-pick="winter"]');
  await page.click('[data-orb-picker]');

  // Drag peeking 3D Entity Orb to right External Window (Chrome) -> single-page authorization
  await page.cmd('Input.setInterceptDrags', { enabled: true });
  intercepted = null;
  const from = await page.point('[data-agent-ball]');
  const to = await page.point('[data-work-window]');
  await page.mouse('mouseMoved', from);
  await page.mouse('mousePressed', from, 1);
  await page.mouse('mouseMoved', { x: from.x + 28, y: from.y - 8 }, 1);
  await waitFor(() => intercepted, 'drag intercepted');
  const dragData = intercepted;
  await page.cmd('Input.dispatchDragEvent', { type: 'dragEnter', x: to.x, y: to.y, data: dragData });
  await page.cmd('Input.dispatchDragEvent', { type: 'dragOver', x: to.x, y: to.y, data: dragData });
  await sleep(200);
  await page.capture('03-drag-scope');
  await page.cmd('Input.dispatchDragEvent', { type: 'drop', x: to.x, y: to.y, data: dragData });
  await page.mouse('mouseReleased', to);
  await page.cmd('Input.setInterceptDrags', { enabled: false });

  await waitFor(() => page.exists('[data-live-toggle]'), 'external window connected');
  await sleep(300);
  // Connecting 1st external window turns ONLY Chrome green ('watching'), leaving Docs & Finder unlinked ('none')!
  assert.equal(await page.attrOf('[data-app-window="announcements"]', 'data-edge-state'), 'watching');
  assert.equal(await page.attrOf('[data-app-window="supplychain"]', 'data-edge-state'), 'none');
  assert.equal(await page.attrOf('[data-app-window="folder"]', 'data-edge-state'), 'none');
  assert.equal(await page.textOf('[data-auto-notes-count]'), '自动·2');

  // STATE 03: Start autonomous work -> switch to sibling task -> general noise stays serene GREEN ('watching') & glides orb to memo!
  await page.click('[data-start-agent]');
  await sleep(200);
  assert.match(await page.textOf('[data-phase-pill]'), /关注 1 处/);
  await page.click('[data-task-id="1"]');
  await waitFor(
    async () => (await page.evalJs(`document.querySelector('.crumb-task')?.innerText`)) === '同业估值对标',
    'switched to sibling task',
  );
  await page.assertAllOrbsRound('03-parallel-idle');

  await page.click('[data-sim-noise]');
  await sleep(650);
  assert.equal(await page.exists('[data-cross-task-cue]'), false, 'General update must NOT interrupt');
  assert.equal(await page.attrOf('[data-task-id="0"]', 'data-task-status'), 'watching');
  assert.equal(await page.attrOf('[data-rail-spotlight]', 'data-rail-spotlight'), 'memo');
  assert.equal(await page.textOf('[data-auto-notes-count]'), '自动·3');
  assert.equal(await page.exists('[data-ext-edge-orb]'), true);
  assert.equal(await page.attrOf('[data-work-window]', 'data-edge-state'), 'watching');
  await waitFor(() => page.exists('[data-quiet-whisper]'), 'quiet whisper');
  await page.assertAllOrbsRound('04-quiet-green');
  await page.capture('04-quiet-green');

  // STATE 04: Trigger urgent official Q4 delay -> RED on primary + linked-urgent on sibling + RED edge ONLY on Chrome!
  await page.click('[data-sim-impact]');
  await waitFor(() => page.exists('[data-cross-task-cue]'), 'state 04 cross-task peek');
  assert.equal(await page.attrOf('[data-task-id="0"]', 'data-task-status'), 'urgent');
  assert.equal(await page.attrOf('[data-task-id="1"]', 'data-task-status'), 'linked-urgent');
  assert.equal(await page.attrOf('[data-rail-spotlight]', 'data-rail-spotlight'), 'task0');
  assert.equal(await page.attrOf('[data-work-window]', 'data-edge-state'), 'urgent');
  assert.equal(await page.textOf('[data-phase-pill]'), '待你拍板');
  await page.assertAllOrbsRound('05-urgent-red-peek');
  await page.capture('05-urgent-red-peek');

  // STATE 04.5: Open in-window Attention Brief (今日留意) + verify Focus Shield toggle + run proactive self-check!
  await page.click('[data-open-brief]');
  await waitFor(() => page.exists('[data-brief-panel]'), 'in-window attention brief drawer');
  const briefBounds = await page.evalJs(`(() => {
    const k = document.querySelector('.kimi-window').getBoundingClientRect();
    const d = document.querySelector('.drawer').getBoundingClientRect();
    const e = document.querySelector('[data-work-window]').getBoundingClientRect();
    return {
      insideKimi: d.left >= k.left - 1 && d.right <= k.right + 1,
      clearOfExternal: d.right <= e.left + 1,
    };
  })()`);
  assert.equal(briefBounds.insideKimi, true, 'Attention Brief drawer must stay inside Kimi window');
  assert.equal(briefBounds.clearOfExternal, true, 'Attention Brief drawer must not cover right external app');
  await page.assertAllOrbsRound('13-attention-brief');
  await page.capture('13-attention-brief');
  // Toggle Focus Shield ON then OFF to verify it works smoothly
  await page.click('[data-focus-shield-toggle]');
  assert.equal(await page.attrOf('[data-focus-shield-toggle]', 'aria-checked'), 'true');
  await page.click('[data-focus-shield-toggle]');
  assert.equal(await page.attrOf('[data-focus-shield-toggle]', 'aria-checked'), 'false');
  await page.click('[data-run-selfcheck]');
  await waitFor(() => page.exists('[data-selfcheck-result]'), 'proactive self-check result');
  await page.evalJs(`const b = document.querySelector('.drawer-body'); if (b) b.scrollTop = 0;`);

  // STATE 05: Jump from Attention Brief directly into Unified Decision Chain + test Cross-Window Evidence Spotlight + inline annotation!
  await page.click('[data-brief-open-review]');
  await waitFor(() => page.exists('[data-impact-graph]'), 'state 05 unified decision chain');
  assert.equal(await page.textOf('[data-phase-pill]'), '核对与拍板');
  const drawerBounds = await page.evalJs(`(() => {
    const k = document.querySelector('.kimi-window').getBoundingClientRect();
    const d = document.querySelector('.drawer').getBoundingClientRect();
    const e = document.querySelector('[data-work-window]').getBoundingClientRect();
    return {
      insideKimi: d.left >= k.left - 1 && d.right <= k.right + 1 && d.top >= k.top - 1 && d.bottom <= k.bottom + 1,
      clearOfExternal: d.right <= e.left + 1,
    };
  })()`);
  assert.equal(drawerBounds.insideKimi, true, 'Review drawer must stay inside Kimi window');
  assert.equal(drawerBounds.clearOfExternal, true, 'Review drawer must not cover right external app');
  await page.click('[data-annotate-btn="summary"]');
  await waitFor(() => page.exists('[data-annotate-input="summary"]'), 'inline annotation editor');
  await page.evalJs(`(() => {
    const el = document.querySelector('[data-annotate-input="summary"]');
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    setter.call(el, '会前先加星提醒，暂不改目标价');
    el.dispatchEvent(new Event('input', { bubbles: true }));
  })()`);
  await page.click('.dc-note-input-row .btn-soft-sm');
  await page.click('[data-spotlight-btn]');
  await waitFor(() => page.exists('[data-spotlighted="true"]'), 'cross-window evidence spotlight on right window');
  await sleep(180);
  await page.assertAllOrbsRound('06-decision-graph');
  await page.capture('06-decision-graph');

  // Verify 3-node toggle (3 处 -> uncheck sibling 'peer' -> 2 处 -> recheck -> 3 处) and apply!
  const btn3 = await page.textOf('[data-apply-revisions]');
  assert.match(btn3, /3 处/);
  await page.click('[data-graph-node="peer"]');
  const btn2 = await page.textOf('[data-apply-revisions]');
  assert.match(btn2, /2 处/);
  await page.click('[data-graph-node="peer"]');
  await page.click('[data-apply-revisions]');
  await sleep(300);

  // Confirming all 3 returns primary to serene 'watching' & sibling to calm 'synced' (not loud green flood!)
  assert.equal(await page.attrOf('[data-task-id="0"]', 'data-task-status'), 'watching');
  assert.equal(await page.attrOf('[data-task-id="1"]', 'data-task-status'), 'synced');
  await waitFor(() => page.exists('[data-sibling-synced-card]'), 'sibling task synced card');

  // Open dedicated Live Knowledge Memo drawer inside Kimi window!
  await page.click('[data-open-auto-notes]');
  await waitFor(() => page.exists('[data-auto-memo-panel]'), 'dedicated auto memo panel');
  await page.capture('12-auto-memo');
  await page.click('.drawer-head .icon');

  // Undo restores both formal docs and sibling synced card
  await page.click('[data-task-id="0"]');
  await waitFor(() => page.exists('[data-applied-banner]'), 'applied banner');
  await page.click('[data-undo-inline]');
  await sleep(250);
  assert.equal(await page.exists('[data-applied-banner]'), false);

  // Switch to RESEARCH SCENARIO (Solid-State Battery: Finder + Chrome arXiv + Obsidian all 3 visible!)
  await page.click('[data-scenario="research"]');
  await waitFor(
    async () => (await page.evalJs(`document.querySelector('.crumb-task')?.innerText`)) === '论文初稿复核',
    'switched to research scenario',
  );
  await page.assertAllOrbsRound('07-research-start');
  await page.capture('07-research-start');

  // Expand 3rd Obsidian mini window to top, then switch back to Finder lablog
  await page.click('[data-app-window="notes"] .ext-mini-head');
  await sleep(160);
  await page.click('[data-app-window="lablog"] .ext-mini-head');

  await page.click('[data-activate-agent]');
  await page.click('[data-connect-once]');
  await waitFor(() => page.exists('[data-live-toggle]'), 'research Finder connected');
  await page.click('[data-start-agent]');
  await page.click('[data-task-id="1"]');
  await page.click('[data-sim-noise]');
  await sleep(650);
  assert.equal(await page.exists('[data-cross-task-cue]'), false);
  assert.equal(await page.attrOf('[data-task-id="0"]', 'data-task-status'), 'watching');

  await page.click('[data-sim-impact]');
  await waitFor(() => page.exists('[data-ext-open-review]'), 'research 3-batch external edge urgent trigger');
  assert.equal(await page.attrOf('[data-task-id="0"]', 'data-task-status'), 'urgent');
  await page.click('[data-ext-open-review]');
  await waitFor(() => page.exists('[data-impact-graph]'), 'research 3-node decision chain');
  assert.match(await page.textOf('[data-apply-revisions]'), /3 处/);
  await page.assertAllOrbsRound('08-research-decision');
  await page.capture('08-research-decision');
  await page.click('.drawer-head .icon');

  // Boundaries drawer capture + arXiv rule live toggle
  await page.click('[data-task-id="0"]');
  await page.click('[data-remove-source]');
  await page.click('[data-app-window="arxiv"] .ext-mini-head');
  await page.click('[data-connect-once]');
  await waitFor(() => page.exists('[data-quiet-card]'), 'unverified preprint filtered');
  await page.click('[data-rule-toggle="empiricalOnly"]');
  await waitFor(() => page.exists('[data-proactive-cue]'), 'toggling off empiricalOnly triggers urgent peek');
  await page.click('[data-open-boundaries]');
  await waitFor(() => page.exists('[data-alert-level="0"]'), 'boundaries drawer');
  await page.assertAllOrbsRound('09-boundaries');
  await page.capture('09-boundaries');

  // Autoplay slow guided annotation bar verification
  await page.click('.drawer-head .icon');
  await page.click('[data-scenario="investing"]');
  await page.click('[data-autoplay]');
  await waitFor(() => page.exists('[data-demo-bar]'), 'autoplay annotation capsule');
  await page.click('[data-demo-pause]');
  await page.click('[data-demo-next]');
  await sleep(320);
  const capText = await page.textOf('[data-demo-bar]');
  assert.match(capText, /02 \/ 06/);
  await page.capture('10-autoplay-caption');
  await page.click('.demo-close-btn');

  // Responsive 430px check
  const mob = await createPage(430, 880, true);
  const overflow = await mob.evalJs(`document.documentElement.scrollWidth > document.documentElement.clientWidth`);
  assert.equal(overflow, false, 'Mobile viewport must have zero horizontal overflow');
  await mob.assertAllOrbsRound('10-mobile');

  assert.deepEqual(errors, [], `Console/Runtime errors occurred: ${errors.join('; ')}`);
  console.log('ALL 5-STATE + CROSS-TASK + LIVING-ORB E2E CHECKS PASSED WITH 0 ERRORS!');
} catch (err) {
  console.error('E2E FAILED:', err);
  if (stderrBuf) console.error('Chrome stderr:', stderrBuf.slice(-800));
  process.exitCode = 1;
} finally {
  chrome.kill();
}
