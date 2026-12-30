import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SCENARIOS,
  createScenarioState,
  evaluateScenario,
  parseLabLines,
  parseSupplyLines,
} from '../src/scenarios/engine.js';

test('investing: initial announcements contain rumor + routine filing, stays quiet under default rules', () => {
  const st = createScenarioState('investing');
  const connected = {
    announcements: { snapshot: st.external.announcements, live: false, lastChecked: '刚刚' },
  };
  const res = evaluateScenario({ ...st, connected });
  assert.equal(res.status, 'quiet');
  assert.equal(res.shouldInterrupt, false);
  assert.equal(res.impacts.length, 0);
  assert.match(res.crossSourceSummary, /1 个外部来源/);
});

test('investing: toggling off officialOnly makes existing unverified rumor trigger 3 impacts (2 docs + sibling task)', () => {
  const st = createScenarioState('investing');
  st.rules = st.rules.map((r) => (r.id === 'officialOnly' ? { ...r, enabled: false } : r));
  const connected = {
    announcements: { snapshot: st.external.announcements, live: true, lastChecked: '刚刚' },
  };
  const res = evaluateScenario({ ...st, connected });
  assert.equal(res.status, 'impact');
  assert.equal(res.shouldInterrupt, true);
  assert.equal(res.impacts.length, 3);
  assert.equal(res.impacts[2].kind, 'sibling_task');
  assert.match(res.headline, /未证实传闻/);
  assert.doesNotMatch(res.impacts[0].proposedText, /Q4/);
  assert.match(res.impacts[0].proposedText, /尚待核实/);
});

test('investing: official Q4 delay shocks thesis, summary, and sibling peer valuation task; alertLevel 0 suppresses interrupt', () => {
  const st = createScenarioState('investing');
  const updatedAnn = {
    ...st.external.announcements,
    capacityWindow: 'Q4',
    items: [
      { id: 'sim-impact', time: '刚刚', ...SCENARIOS.investing.simulations.announcements.impactItem },
      ...st.external.announcements.items,
    ],
  };
  const connected = {
    announcements: { snapshot: updatedAnn, live: true, lastChecked: '刚刚' },
  };
  const res = evaluateScenario({ ...st, connected, alertLevel: 1 });
  assert.equal(res.status, 'impact');
  assert.equal(res.shouldInterrupt, true);
  assert.deepEqual(
    res.impacts.map((x) => x.id),
    ['thesis', 'summary', 'peer'],
  );
  assert.match(res.impacts[0].proposedText, /Q4/);
  assert.match(res.impacts[2].proposedText, /24\.5x/);

  const silentRes = evaluateScenario({ ...st, connected, alertLevel: 0 });
  assert.equal(silentRes.status, 'impact');
  assert.equal(silentRes.shouldInterrupt, false);
});

test('investing: 3rd source (Finder folder) margin-cut xlsx triggers cross-source impact', () => {
  const st = createScenarioState('investing');
  const updatedFolder = {
    files: [
      { id: 'f-imp', time: '刚刚', ...SCENARIOS.investing.simulations.folder.impactFile },
      ...st.external.folder.files,
    ],
  };
  const res = evaluateScenario({
    ...st,
    connected: {
      announcements: { snapshot: st.external.announcements, live: true },
      folder: { snapshot: updatedFolder, live: true },
    },
  });
  assert.equal(res.status, 'impact');
  assert.match(res.headline, /3\.5%/);
  assert.match(res.crossSourceSummary, /2 个外部来源/);
});

test('investing: supplychain unverified rumor stays quiet, verified multi-source discount triggers impact', () => {
  const st = createScenarioState('investing');
  const noiseNotes = parseSupplyLines('匿名群友（未核实）：听说年底可能再让利 3%');
  const quietRes = evaluateScenario({
    ...st,
    connected: { supplychain: { snapshot: { notes: noiseNotes }, live: true } },
  });
  assert.equal(quietRes.status, 'quiet');

  const verifiedNotes = parseSupplyLines('两家一级供应商交叉实锤：Q3 框架协议确认降价 3.5%，毛利率承压');
  const impactRes = evaluateScenario({
    ...st,
    connected: { supplychain: { snapshot: { notes: verifiedNotes }, live: true } },
  });
  assert.equal(impactRes.status, 'impact');
  assert.match(impactRes.headline, /3\.5%/);
});

test('research: duplicate decay from same cell batch stays quiet below 3 unique batches', () => {
  const st = createScenarioState('research');
  const dupEntries = [
    ...st.external.lablog.entries,
    ...SCENARIOS.research.simulations.lablog.noiseEntries.map((e, i) => ({ id: `n-${i}`, ...e })),
  ];
  const res = evaluateScenario({
    ...st,
    connected: { lablog: { snapshot: { entries: dupEntries }, live: true } },
  });
  assert.equal(res.status, 'quiet');
  assert.equal(res.shouldInterrupt, false);
  assert.match(res.summary, /1 批独立电芯/);
});

test('research: 3 independent 60C decay cell batches trigger 2 paper sections + sibling figures task', () => {
  const st = createScenarioState('research');
  const impactEntries = [
    ...st.external.lablog.entries,
    ...SCENARIOS.research.simulations.lablog.impactEntries.map((e, i) => ({ id: `i-${i}`, ...e })),
  ];
  const res = evaluateScenario({
    ...st,
    connected: { lablog: { snapshot: { entries: impactEntries }, live: true } },
  });
  assert.equal(res.status, 'impact');
  assert.equal(res.shouldInterrupt, true);
  assert.deepEqual(
    res.impacts.map((x) => x.id),
    ['results', 'related', 'figures'],
  );
  assert.equal(res.impacts[2].kind, 'sibling_task');
  assert.match(res.headline, /3 批独立电芯/);
  assert.match(res.impacts[0].proposedText, /B07 480 次跌破 76%，B11 450 次降至 74%/);
  assert.match(res.impacts[2].proposedText, /Fig\. S2/);
});

test('research: 3rd source (Obsidian lab notes) advisor confirmation triggers impact; unverified preprint filtered', () => {
  const st = createScenarioState('research');
  const quietArxiv = evaluateScenario({
    ...st,
    connected: { arxiv: { snapshot: st.external.arxiv, live: true } },
  });
  assert.equal(quietArxiv.status, 'quiet');
  assert.match(quietArxiv.summary, /预印本/);

  // Turn off empiricalOnly
  const relaxedRules = st.rules.map((r) => (r.id === 'empiricalOnly' ? { ...r, enabled: false } : r));
  const relaxedRes = evaluateScenario({
    ...st,
    rules: relaxedRules,
    connected: { arxiv: { snapshot: st.external.arxiv, live: true } },
  });
  assert.equal(relaxedRes.status, 'impact');

  // Add empirical Joule paper under strict rules
  const withEmpirical = {
    papers: [
      { id: 'joule', ...SCENARIOS.research.simulations.arxiv.impactPaper },
      ...st.external.arxiv.papers,
    ],
  };
  const strictRes = evaluateScenario({
    ...st,
    connected: { arxiv: { snapshot: withEmpirical, live: true } },
  });
  assert.equal(strictRes.status, 'impact');
  assert.match(strictRes.headline, /实测论文/);

  // 3rd source Obsidian advisor confirmation
  const withAdvisorNote = {
    items: [
      { id: 'adv', time: '刚刚', ...SCENARIOS.research.simulations.notes.impactItem },
      ...st.external.notes.items,
    ],
  };
  const obsRes = evaluateScenario({
    ...st,
    connected: { notes: { snapshot: withAdvisorNote, live: true } },
  });
  assert.equal(obsRes.status, 'impact');
  assert.match(obsRes.headline, /导师组会确认/);
});

test('research: custom text parser recognizes 60C decay vs minor notes accurately', () => {
  const rows = parseLabLines('B13：60°C 高温循环 420 次容量跌破 77%\nB14：电镜图例字号微调\nB15：60°C 下界面阻抗升高 3 倍发生严重衰减\nB16：高温下出现明显副反应导致容量下降');
  assert.equal(rows.filter((r) => r.signal === 'decay').length, 3);
  assert.equal(rows.filter((r) => r.signal === 'minor').length, 1);
});
