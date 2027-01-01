import { investingScenario } from './investing.js';
import { researchScenario } from './research.js';

export const SCENARIOS = {
  investing: investingScenario,
  research: researchScenario,
};

export const COLORS = [
  { key: 'blue', name: '蓝色', ink: '#135db4', mid: '#186BDC', tint: '#eaf3ff', wash: '#f4f8ff', bar: '#72a8fb', hue: 'none' },
  { key: 'purple', name: '紫色', ink: '#7145b5', mid: '#7748C8', tint: '#f1ebff', wash: '#f9f6ff', bar: '#ac8beb', hue: 'hue-rotate(48deg)' },
  { key: 'teal', name: '青绿', ink: '#007666', mid: '#0C8377', tint: '#e1f6ef', wash: '#f3fbf8', bar: '#52b7a3', hue: 'hue-rotate(-45deg) saturate(.86) brightness(.88)' },
  { key: 'orange', name: '橙色', ink: '#a65015', mid: '#B25B13', tint: '#fff0e1', wash: '#fff8f0', bar: '#ed9a59', hue: 'hue-rotate(178deg) saturate(1.32) brightness(1.15)' },
];

export const ORB_THEMES = [
  { id: 'winter', label: '冬日微雪', desc: '飘雪 + 偶尔轻抖掉雪' },
  { id: 'christmas', label: '圣诞帽', desc: '节日限定小帽' },
  { id: 'night', label: '深夜模式', desc: '待机打哈欠，遇事秒醒' },
  { id: 'clear', label: '纯净日常', desc: '经典柔光球体' },
  { id: 'auto', label: '自动感应', desc: '随本地时间与季节变化' },
];

export function themeStyle(c) {
  return {
    '--ink': c.ink,
    '--accent': c.mid,
    '--tint': c.tint,
    '--wash': c.wash,
    '--bar': c.bar,
    '--shift': c.hue,
  };
}

export const ALERT_LEVELS = [
  {
    id: 0,
    label: '只默默记下',
    shortLabel: '静默备忘',
    shortHint: '只记进备忘，不打扰',
    desc: '不打断你；有新内容自动写进「实时资料备忘」，侧栏任务名变绿，空了再看。',
  },
  {
    id: 1,
    label: '影响结论时提醒我',
    shortLabel: '影响结论时',
    shortHint: '动摇假设才流光轻提醒',
    desc: '普通更新自动记进备忘；只有动摇原稿结论时，才以柔和流光玻璃轻提醒你拍板。',
  },
  {
    id: 2,
    label: '有新变化就提醒我',
    shortLabel: '有新变化就',
    shortHint: '一有更新立刻提醒',
    desc: '只要你交给 Kimi 的外部页面或文件夹有新内容，立刻提醒你查看。',
  },
];

function clone(v) {
  return JSON.parse(JSON.stringify(v));
}

export function createScenarioState(scenarioId) {
  const sc = SCENARIOS[scenarioId];
  return {
    scenarioId,
    agentPhase: 'idle', // 'idle' (01) | 'configuring' (02) | 'working' (03) | 'intervening' (04)
    hasQuietUpdate: false,
    autoUpdateNotes: true,
    autoNotes: [
      {
        id: 'auto-init',
        time: '周三 18:00',
        source: sc.contextChip,
        appName: '项目底稿',
        title: `已记住核心假设，等待连接外部资料自动补充`,
        action: '基线就绪',
        kind: 'baseline',
      },
    ],
    activeTab: sc.tabs[0].id,
    activeTask: 0,
    rules: clone(sc.initialRules),
    docs: clone(sc.initialDocs),
    docAnnotations: {},
    siblingSynced: false,
    appliedHistory: [],
    external: clone(sc.initialExternal),
    connected: {},
    alertLevel: 1,
    until: sc.deadline,
    draftEnabled: true,
    evaluation: null,
    pendingCue: false,
    snoozed: false,
    focusShield: false,
    learnedPreference: false,
    selfCheckResult: null,
    logs: [
      {
        id: 'init',
        time: '周三 18:00',
        source: '日常讨论',
        interrupted: false,
        outcome: '已整理初稿结论。左滑结论卡片可让 Kimi 开始帮你盯着外部变化。',
        tag: '基线就绪',
      },
    ],
  };
}

export function parseLabLines(raw) {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, idx) => {
      const m = line.match(/^([^:：\t]{1,20})[：:\t]\s*(.+)$/);
      const participant = m ? m[1].trim() : `B${20 + idx}`;
      const text = m ? m[2].trim() : line;
      const isDecay =
        /衰减|跌破|跌至|降至|高温|60\s*[°℃Cc]|阻抗升|副反应|失效|容量下降|低于\s*80%/.test(text) &&
        !/无衰减|保持稳定|保持率\s*9[0-9]%/.test(text);
      const isPositive = /稳定|平稳|9[0-9]%|正常|优异|无漂移/.test(text) && !isDecay;
      return {
        id: `custom-log-${idx}-${participant}`,
        participant,
        fileName: `${participant}_custom_run.csv`,
        size: '96 KB',
        week: '第 3 周',
        signal: isDecay ? 'decay' : isPositive ? 'positive' : 'minor',
        text,
      };
    });
}

export function formatLabLines(entries) {
  return entries.map((e) => `${e.participant}：${e.text}`).join('\n');
}

export function parseSupplyLines(raw) {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, idx) => {
      const m = line.match(/^([^:：\t]{1,28})[：:\t]\s*(.+)$/);
      const author = m ? m[1].trim() : `渠道调研 ${idx + 1}`;
      const text = m ? m[2].trim() : line;
      const verified =
        /实锤|确认|交叉|正式|官方|公告|一级供应商|调价函/.test(author + text) &&
        !/未核实|听说|传闻|匿名/.test(author + text);
      const topic = /降价|折让|让利|毛利|成本上涨|压低/.test(text)
        ? 'margin'
        : /延期|推迟|环评|产能|停产/.test(text)
          ? 'capacity'
          : 'neutral';
      return {
        id: `custom-sc-${idx}`,
        author,
        time: '刚刚',
        verified,
        topic,
        text,
      };
    });
}

export function formatSupplyLines(notes) {
  return notes.map((n) => `${n.author}：${n.text}`).join('\n');
}

function ruleEnabled(rules, id) {
  return Boolean(rules.find((r) => r.id === id)?.enabled);
}

/**
 * Pure deterministic reasoning engine shared by both scenarios.
 * Supports multi-source cross-checking (up to 3 external desktop sources) and sibling task linkage.
 */
export function evaluateScenario({ scenarioId, rules, connected, docs, alertLevel }) {
  const sc = SCENARIOS[scenarioId];
  const connectedKeys = Object.keys(connected);
  if (connectedKeys.length === 0) {
    return null;
  }

  if (scenarioId === 'investing') {
    return evaluateInvesting({ sc, rules, connected, docs, alertLevel });
  }
  return evaluateResearch({ sc, rules, connected, docs, alertLevel });
}

function buildConnectedNames(sc, connected) {
  return Object.keys(connected)
    .map((k) => {
      const t = sc.tabs.find((x) => x.id === k);
      return t ? `${t.appName} ${t.label}` : k;
    })
    .join('、');
}

function evaluateInvesting({ sc, rules, connected, docs, alertLevel }) {
  const officialOnly = ruleEnabled(rules, 'officialOnly');
  const coreThesisOnly = ruleEnabled(rules, 'coreThesisOnly');
  const ann = connected.announcements?.snapshot;
  const sup = connected.supplychain?.snapshot;
  const fld = connected.folder?.snapshot;

  const capacityDelayedOfficial =
    ann &&
    (ann.capacityWindow === 'Q4' ||
      ann.items.some(
        (i) =>
          (i.impactType === 'capacity_delay' && (i.official || !officialOnly)) ||
          (!officialOnly && i.impactType === 'rumor_capacity'),
      ));
  const capacityRumorOnly =
    ann &&
    !capacityDelayedOfficial &&
    ann.items.some((i) => i.impactType === 'rumor_capacity' && !i.official);

  const folderMarginHit =
    fld && fld.files.some((f) => f.impactType === 'margin_cut' && (f.official || !officialOnly));
  const pricingOfficial =
    (ann && ann.customerPricing === 'discount') ||
    (sup && sup.notes.some((n) => n.topic === 'margin' && (n.verified || !officialOnly))) ||
    Boolean(folderMarginHit);
  const pricingRumorOnly =
    sup && !pricingOfficial && sup.notes.some((n) => n.topic === 'margin' && !n.verified);
  const supplyCapacityHit =
    sup && sup.notes.some((n) => n.topic === 'capacity' && (n.verified || !officialOnly));

  const hasCapacityImpact = Boolean(capacityDelayedOfficial || supplyCapacityHit);
  const hasMarginImpact = Boolean(pricingOfficial);
  const hasAnySignal = hasCapacityImpact || hasMarginImpact;

  const confirmedDelay =
    ann?.capacityWindow === 'Q4' && ann.items.some((i) => i.impactType === 'capacity_delay' && i.official);
  const confirmedPricing =
    ann?.customerPricing === 'discount' ||
    sup?.notes.some((n) => n.verified && n.topic === 'margin') ||
    Boolean(folderMarginHit);
  const confirmedDiscount =
    ann?.customerPricing === 'discount' ||
    sup?.notes.some((n) => n.verified && n.topic === 'margin' && /3[.]5%/.test(n.text)) ||
    Boolean(folderMarginHit);
  const priceChange = confirmedDiscount ? '大客户报价下调 3.5%' : '价格假设需要核对';
  const firedByRumor =
    !officialOnly &&
    !confirmedDelay &&
    !confirmedPricing &&
    !sup?.notes.some((n) => n.verified && n.topic === 'capacity');

  const connectedNames = buildConnectedNames(sc, connected);
  const sourceCount = Object.keys(connected).length;
  const totalItems =
    (ann?.items?.length || 0) + (sup?.notes?.length || 0) + (fld?.files?.length || 0);

  const metrics = [
    {
      id: 'capacity',
      label: '海外二期投产进度',
      value: hasCapacityImpact ? (confirmedDelay ? '延至 Q4' : '排期待核实') : '原定 Q3',
      status: hasCapacityImpact ? 'alert' : 'ok',
      pct: hasCapacityImpact ? 42 : 82,
    },
    {
      id: 'margin',
      label: '端侧模组综合毛利率',
      value: hasMarginImpact ? (confirmedPricing ? '需重新测算' : '报价待核实') : '原稿 23.5%',
      status: hasMarginImpact ? 'alert' : 'ok',
      pct: hasMarginImpact ? 52 : 78,
    },
  ];

  if (!hasAnySignal) {
    const filteredParts = [];
    if (capacityRumorOnly) filteredParts.push('1 条未证实的验收传闻');
    if (pricingRumorOnly) filteredParts.push('1 条未确认的调价消息');
    if (ann?.items.some((i) => i.impactType === 'noise')) filteredParts.push('常规公告');
    if (fld?.files?.length) filteredParts.push(`${fld.files.length} 份本地资料`);

    const quietReason =
      filteredParts.length > 0
        ? `已自动整理${filteredParts.join('与')}进备忘，核心假设暂未受影响。`
        : '现有资料未显示投产时间或报价有变化。';

    const shouldInterrupt = alertLevel === 2;
    return {
      status: 'quiet',
      shouldInterrupt,
      metrics,
      headline: '投产时间和报价暂无变化',
      cueHeadline: '有新内容，原稿暂时不用改',
      summary: quietReason,
      crossSourceSummary: `已自动同步 ${sourceCount} 个外部来源（${connectedNames}），共扫描 ${totalItems} 条资料；已过滤未证实传闻，核心结论暂无需改动。`,
      sourceNode: {
        id: 'src',
        title: connected.announcements ? 'Chrome 公告' : connected.folder ? 'Finder 资料夹' : 'Docs 调研',
        detail: filteredParts[0] || '常规信息更新',
      },
      impactTabIds: [],
      triggeredRule: {
        id: officialOnly ? 'officialOnly' : 'coreThesisOnly',
        title: officialOnly ? '只看已核实的消息' : '原稿暂时不用改',
        quote: officialOnly ? '只看正式公告、已核实调研和正式文件' : '投产时间或价格变化时再叫我',
      },
      impacts: [],
      evidenceItems: [
        ...(ann?.items || []).map((i) => ({
          source: i.source,
          title: i.title,
          text: i.text,
          badge: i.official ? '官方常规' : '未证实传闻 · 已过滤',
          relevant: false,
        })),
        ...(sup?.notes || []).map((n) => ({
          source: n.author,
          title: n.topic === 'margin' ? '价格传闻' : '良率调研',
          text: n.text,
          badge: n.verified ? '良率正常' : '单源未核实 · 已过滤',
          relevant: false,
        })),
        ...(fld?.files || []).map((f) => ({
          source: f.fileName,
          title: '本地研报资料',
          text: f.text,
          badge: '已归档备忘',
          relevant: false,
        })),
      ],
    };
  }

  let headline;
  let cueHeadline;
  let sourceTitle;
  let sourceDetail;
  let proposedThesis;
  let proposedSummary;
  let proposedPeer;

  const delay = confirmedDelay ? '海外二期投产从 Q3 延至 Q4' : '海外二期投产时间待核实';
  if (firedByRumor) {
    const topic = hasCapacityImpact && hasMarginImpact ? '投产时间和报价' : hasCapacityImpact ? '投产时间' : '客户报价';
    headline = `未证实传闻涉及${topic}，建议先核实`;
    cueHeadline = `${topic}有新消息但尚未确认，要看下来源吗？`;
    sourceTitle = '未证实的消息';
    sourceDetail = topic;
    proposedThesis = `${docs.thesis.text} 关于${topic}的新消息尚待核实。`;
    proposedSummary = `${docs.summary.text} 会前需再确认${topic}。`;
    proposedPeer = `${docs.peer.text}（注：关于${topic}的盘中传闻待核实）`;
  } else {
    const changes = [];
    if (hasCapacityImpact) changes.push(delay);
    if (hasMarginImpact) changes.push(confirmedPricing ? priceChange : '客户报价待核实');
    headline = changes.join('，');
    cueHeadline = `${headline}。研报两处章节及同项目「同业估值对标」均需核对。`;
    sourceTitle = confirmedDelay
      ? hasMarginImpact
        ? '公告与调研/文件'
        : 'Chrome 公司公告'
      : folderMarginHit
        ? 'Finder 资料夹'
        : 'Docs 供应链调研';
    sourceDetail = confirmedDelay ? '投产时间 Q3 → Q4' : hasMarginImpact ? '大客户报价 -3.5%' : '投产排期';
    proposedThesis = `${headline}。${confirmedDelay ? '公司预计全年有效出货量将下调约 12%。' : ''}全年盈利预测待重新测算。`;
    proposedSummary = `${headline}。原估值基于此前的排期和报价，需在更新盈利预测后复核。`;
    proposedPeer = `由于${headline}，星澜智造原「24.5x PE 估值溢价（基于 Q3 率先放量）」假设已动摇，建议同步下调对标溢价区间。`;
  }

  const evidenceItems = [];
  if (ann) {
    if (confirmedDelay) {
      evidenceItems.push({
        source: '对照研报原稿',
        title: '海外二期投产窗口 → 延期至 Q4',
        text: '研报按第三季度投产测算。新公告的时间比原定计划晚一个季度。',
        badge: '直接冲突',
        relevant: true,
      });
    }
    for (const item of ann.items) {
      const relevant =
        item.impactType === 'capacity_delay' || (!officialOnly && item.impactType === 'rumor_capacity');
      evidenceItems.push({
        source: item.source,
        title: item.title,
        text: item.text,
        badge: relevant ? (item.official ? '正式公告' : '未证实·按条件纳入') : '已记备忘',
        relevant,
      });
    }
  }
  if (sup) {
    for (const note of sup.notes) {
      const relevant =
        (note.topic === 'margin' || note.topic === 'capacity') && (note.verified || !officialOnly);
      evidenceItems.push({
        source: note.author,
        title: note.topic === 'margin' ? '价格与毛利线索' : note.topic === 'capacity' ? '产能线索' : '排单良率',
        text: note.text,
        badge: relevant ? (note.verified ? '已核实' : '单源·按条件纳入') : '未触发',
        relevant,
      });
    }
  }
  if (fld) {
    for (const file of fld.files) {
      const relevant = file.impactType === 'margin_cut' && (file.official || !officialOnly);
      evidenceItems.push({
        source: file.fileName,
        title: relevant ? '盈利下修文件' : '常规资料文件',
        text: file.text,
        badge: relevant ? '关键文件' : '已记备忘',
        relevant,
      });
    }
  }

  const impactTabIds = [];
  if (capacityDelayedOfficial || (ann && ann.customerPricing === 'discount')) impactTabIds.push('announcements');
  if (supplyCapacityHit || (sup && sup.notes.some((n) => n.topic === 'margin' && (n.verified || !officialOnly)))) {
    impactTabIds.push('supplychain');
  }
  if (folderMarginHit) impactTabIds.push('folder');

  const deltaThesisBefore = hasCapacityImpact ? '海外二期 Q3 如期投产' : '综合毛利率维持 23.5%';
  const deltaThesisAfter = firedByRumor
    ? '出现未核实传闻，标注待核实'
    : hasCapacityImpact && hasMarginImpact
      ? '投产延至 Q4，且报价下调 3.5%'
      : hasCapacityImpact
        ? '延至 Q4，全年出货预计 -12%'
        : '大客户降价 3.5%，毛利率承压至 21.4%';
  const deltaSummaryBefore = '维持「买入」· 目标价 68 元';
  const deltaSummaryAfter = firedByRumor
    ? '会前补充核实提示，暂不改评级'
    : '盈利预测待重算，目标价需复核';
  const deltaPeerBefore = '24.5x PE（基于 Q3 率先放量）';
  const deltaPeerAfter = firedByRumor
    ? '附注盘中传闻待核实'
    : '放量/毛利前提动摇，建议下调溢价区间';

  const shouldInterrupt = alertLevel >= 1;
  return {
    status: 'impact',
    shouldInterrupt,
    impactTabIds,
    metrics,
    headline,
    cueHeadline,
    decisionPrompt: firedByRumor
      ? `收到关于${hasCapacityImpact ? '投产排期' : '客户报价'}的未证实消息，要不要先记入备忘、暂不改正式研报？`
      : `${headline}，是否同步下调研报假设，并把新口径传给「同业估值对标」？`,
    verifyEstimate: '约 10 秒',
    summary: '已定位研报两处正式章节，并顺带发现同项目「同业估值对标」受影响。',
    crossSourceSummary: `已交叉核对 ${sourceCount} 个外部来源（${connectedNames}，共 ${totalItems} 条）：锁定「${headline}」，联动定位 2 份正式文档与 1 个关联任务。`,
    sourceNode: {
      id: 'src',
      title: sourceTitle,
      detail: sourceDetail,
    },
    triggeredRule: {
      id: firedByRumor ? 'coreThesisOnly' : coreThesisOnly ? 'coreThesisOnly' : 'officialOnly',
      title: firedByRumor ? '包含未核实消息' : '排期或价格有变',
      quote: firedByRumor ? '当前允许提醒未核实消息，原数据暂保留' : '投产时间或客户报价受影响时提醒',
    },
    impacts: [
      {
        id: 'thesis',
        kind: 'doc',
        sourceTabId: impactTabIds[0] || 'announcements',
        docTitle: docs.thesis.docTitle,
        section: docs.thesis.section,
        deltaBefore: deltaThesisBefore,
        deltaAfter: deltaThesisAfter,
        oldText: docs.thesis.text,
        proposedText: proposedThesis,
      },
      {
        id: 'summary',
        kind: 'doc',
        sourceTabId: impactTabIds[0] || 'announcements',
        docTitle: docs.summary.docTitle,
        section: docs.summary.section,
        deltaBefore: deltaSummaryBefore,
        deltaAfter: deltaSummaryAfter,
        oldText: docs.summary.text,
        proposedText: proposedSummary,
      },
      {
        id: 'peer',
        kind: 'sibling_task',
        sourceTabId: impactTabIds[0] || 'announcements',
        contextHandoff: `自动传给该任务：${headline} → 提示复核 24.5x PE 溢价假设`,
        docTitle: docs.peer.docTitle,
        section: docs.peer.section,
        deltaBefore: deltaPeerBefore,
        deltaAfter: deltaPeerAfter,
        oldText: docs.peer.text,
        proposedText: proposedPeer,
      },
    ],
    evidenceItems,
  };
}

function evaluateResearch({ sc, rules, connected, docs, alertLevel }) {
  const reversalOnly = ruleEnabled(rules, 'reversalOnly');
  const empiricalOnly = ruleEnabled(rules, 'empiricalOnly');
  const lab = connected.lablog?.snapshot;
  const arxiv = connected.arxiv?.snapshot;
  const notes = connected.notes?.snapshot;

  const entries = lab?.entries || [];
  const isDecayEntry = (e) => e.signal === 'decay' || e.signal === 'fatigue';
  const decayBatches = new Set(
    entries.filter(isDecayEntry).map((e) => e.participant.trim().toLowerCase()),
  );
  const decayCount = decayBatches.size;
  const decayTotalRows = entries.filter(isDecayEntry).length;

  const threshold = reversalOnly ? 3 : 1;
  const hasDecayReversal = lab && decayCount >= threshold;

  const papers = arxiv?.papers || [];
  const qualifyingPapers = papers.filter((p) => p.challengesGap && (p.empirical || !empiricalOnly));
  const filteredPreprints = papers.filter((p) => p.challengesGap && !p.empirical && empiricalOnly);
  const hasPaperImpact = arxiv && qualifyingPapers.length > 0;

  const noteItems = notes?.items || [];
  const qualifyingNotes = noteItems.filter(
    (n) => (n.impactType === 'temp_reversal' && (n.verified || !empiricalOnly)) || (n.impactType === 'temp_concern' && !empiricalOnly),
  );
  const hasNoteImpact = notes && qualifyingNotes.length > 0;

  const hasAnySignal = Boolean(hasDecayReversal || hasPaperImpact || hasNoteImpact);

  const connectedNames = buildConnectedNames(sc, connected);
  const sourceCount = Object.keys(connected).length;
  const totalItems = entries.length + papers.length + noteItems.length;

  const metrics = [
    {
      id: 'decay',
      label: '60°C 衰减批次',
      value: lab
        ? hasDecayReversal
          ? `${decayCount} 批（已达到提醒条件）`
          : `${decayCount} 批（满 ${threshold} 批提醒）`
        : '尚未关联文件夹',
      status: hasDecayReversal ? 'alert' : 'ok',
      pct: Math.min(100, Math.max(20, Math.round((decayCount / 4) * 100))),
    },
    {
      id: 'literature',
      label: '实测论文 / 组会',
      value:
        hasPaperImpact || hasNoteImpact
          ? `检测到 ${(qualifyingPapers.length || 0) + (qualifyingNotes.length || 0)} 项需核对`
          : filteredPreprints.length > 0
            ? `${filteredPreprints.length} 篇未公开数据预印本（已过滤）`
            : '暂无冲突新发现',
      status: hasPaperImpact || hasNoteImpact ? 'alert' : 'ok',
      pct: hasPaperImpact || hasNoteImpact ? 88 : 22,
    },
  ];

  if (!hasAnySignal) {
    const parts = [];
    if (lab) {
      parts.push(
        decayTotalRows > decayCount
          ? `已自动检测 ${decayTotalRows} 份异常文件，来自 ${decayCount} 批独立电芯（同批复测只算 1 批），满 ${threshold} 批再提醒`
          : `已检测 ${entries.length} 份测试文件，当前 ${decayCount} 批电芯出现高温衰减，满 ${threshold} 批再提醒`,
      );
    }
    if (filteredPreprints.length > 0) {
      parts.push(`暂不采用 ${filteredPreprints.length} 篇未公开数据的预印本`);
    } else if (arxiv) {
      parts.push('新上线文献未包含 60°C 高温实测数据');
    }
    if (notes) {
      parts.push(`已同步 ${noteItems.length} 条组会笔记进备忘`);
    }

    return {
      status: 'quiet',
      shouldInterrupt: alertLevel === 2,
      metrics,
      headline: '已自动检测，论文暂时不用改',
      cueHeadline: '检测到新文件或笔记，尚未达到提醒条件',
      summary: `${parts.join('。')}。`,
      crossSourceSummary: `已自动同步 ${sourceCount} 个外部来源（${connectedNames}），共整理 ${totalItems} 条记录；均已归档至实时备忘，正文暂无需修改。`,
      sourceNode: {
        id: 'src',
        title: lab ? 'Finder 测试数据' : notes ? 'Obsidian 组会' : 'Chrome arXiv',
        detail: lab ? `${decayCount}/${threshold} 批 60°C 衰减` : '暂未触发修订条件',
      },
      impactTabIds: [],
      triggeredRule: {
        id: lab ? 'reversalOnly' : 'empiricalOnly',
        title: lab ? '满 3 批独立电芯' : '只看带数据论文',
        quote: lab ? '同一电芯批次重复补测只计 1 批' : '只对照附原始实验数据的论文与确认记录',
      },
      impacts: [],
      evidenceItems: [
        ...entries.map((e) => ({
          source: `${e.fileName || e.participant} · ${e.week}`,
          title: isDecayEntry(e) ? '60°C 容量衰减' : e.signal === 'positive' ? '常温循环正常' : '例行校准/标注',
          text: e.text,
          badge: isDecayEntry(e) ? '已记备忘' : '已自动归档',
          relevant: false,
        })),
        ...papers.map((p) => ({
          source: p.venue,
          title: p.title,
          text: p.summary,
          badge: p.challengesGap ? '未公开数据·已过滤' : '综述/理论·已归档',
          relevant: false,
        })),
        ...noteItems.map((n) => ({
          source: n.author,
          title: n.title,
          text: n.text,
          badge: n.verified ? '组会备忘' : '口头提示·待实测',
          relevant: false,
        })),
      ],
    };
  }

  const batchList = [...decayBatches].map((b) => b.toUpperCase()).join('、');
  const paperNames = qualifyingPapers.map((p) => p.title.split(':')[0]).join('、');
  const firedByUnverifiedPaper = hasPaperImpact && qualifyingPapers.every((p) => !p.empirical);

  const observation = `检测到 ${decayCount} 批独立电芯在 60°C 下容量快速衰减`;
  const literature = firedByUnverifiedPaper
    ? '有一篇预印本提及 55°C 以上涂层分解，原始数据待核实'
    : 'Joule 新发表 60°C 界面降解实测论文，建议核对第 2 节';
  const noteText = '导师组会确认 60°C 界面副反应，建议收窄正文并补充 Fig. S2';

  const headline = hasDecayReversal
    ? `${observation}${hasPaperImpact ? '，另有实测论文印证' : hasNoteImpact ? '，且组会已确认' : ''}`
    : hasPaperImpact
      ? literature
      : noteText;

  const cueHeadline = hasDecayReversal
    ? `${observation}（${batchList}）。正文两节与同项目「补充材料图表排版」都建议核对。`
    : hasPaperImpact
      ? `${literature}，并建议核对补充材料图表。`
      : `${noteText}。`;

  const sourceTitle = hasDecayReversal
    ? hasPaperImpact || hasNoteImpact
      ? '测试数据与文献/组会'
      : 'Finder 测试数据'
    : hasPaperImpact
      ? firedByUnverifiedPaper
        ? '未公开数据预印本'
        : 'Joule 2026 实测论文'
      : 'Obsidian 组会笔记';

  const sourceDetail = hasDecayReversal
    ? `批次 ${batchList}`
    : hasPaperImpact
      ? paperNames.slice(0, 26)
      : '导师复核确认';

  const baseline = '在 25°C 常温下，新界面涂层电芯经历 1,000 次循环后容量保持率达 92%。';
  const details = [];
  for (const sample of sc.simulations.lablog.impactEntries) {
    if (entries.some((e) => isDecayEntry(e) && e.participant === sample.participant && e.text === sample.text)) {
      details.push(sample.participant === 'B07' ? 'B07 480 次跌破 76%' : 'B11 450 次降至 74%');
    }
  }
  const proposedResults = hasDecayReversal
    ? `${baseline}但在 60°C 高温测试中，${decayCount} 批独立电芯（${batchList}）在 500 次循环内容量跌破 80%${details.length ? `（其中 ${details.join('，')}）` : ''}，建议将稳定结论限定为常温区间并补充高温界面机制讨论。`
    : `${baseline}结合最新组会/文献反馈，60°C 高温区间的长循环稳定性存在界面降解风险，建议收窄宽温域表述。`;
  const proposedRelated = !hasPaperImpact
    ? '本研究进一步区分了 LLZO 界面涂层在 25°C 常温与 60°C 高温下的循环表现，补充了高温界面阻抗演化的实测局限。'
    : firedByUnverifiedPaper
      ? '近期有预印本提及 55°C 以上 LLZO 涂层界面可能发生分解，但尚未公开原始循环曲线，具体衰减幅度仍待复核。'
      : '近期 Joule（2026）基于 36 组开源 60°C 长循环数据指出同类氧化物涂层存在高温界面降解。本研究在此基础上对照分析了常温稳定与高温衰减的边界条件。';
  const proposedFigures = hasDecayReversal
    ? `建议在 Fig. S2 增补第 4 栏：60°C 高温循环对比曲线（${batchList} 批次，500 次内容量跌破 80%），与 25°C 常温曲线并排对照。`
    : `建议在 Fig. S2 增补 60°C 高温界面对照说明栏位，与正文收窄后的温域结论保持一致。`;

  const evidenceItems = [
    ...entries.map((e) => ({
      source: `${e.fileName || e.participant} · ${e.week}`,
      title: isDecayEntry(e) ? '60°C 容量衰减' : e.signal === 'positive' ? '常温循环正常' : '例行校准/标注',
      text: e.text,
      badge: isDecayEntry(e) ? '独立批次异常' : '背景参考',
      relevant: isDecayEntry(e) && Boolean(hasDecayReversal),
    })),
    ...papers.map((p) => {
      const relevant = p.challengesGap && (p.empirical || !empiricalOnly);
      return {
        source: p.venue,
        title: p.title,
        text: p.summary,
        badge: relevant ? (p.empirical ? '开源实测数据' : '预印本·按条件纳入') : '已过滤',
        relevant,
      };
    }),
    ...noteItems.map((n) => {
      const relevant =
        (n.impactType === 'temp_reversal' && (n.verified || !empiricalOnly)) ||
        (n.impactType === 'temp_concern' && !empiricalOnly);
      return {
        source: n.author,
        title: n.title,
        text: n.text,
        badge: relevant ? '组会确认' : '已记备忘',
        relevant,
      };
    }),
  ];

  const impactTabIds = [];
  if (hasDecayReversal) impactTabIds.push('lablog');
  if (hasPaperImpact) impactTabIds.push('arxiv');
  if (hasNoteImpact) impactTabIds.push('notes');

  return {
    status: 'impact',
    shouldInterrupt: alertLevel >= 1,
    impactTabIds,
    metrics,
    headline,
    cueHeadline,
    decisionPrompt: hasDecayReversal
      ? `${observation}，是否收窄正文「宽温域稳定」结论，并在「补充材料图表排版」中增补 60°C 曲线？`
      : `${headline}，是否同步核对正文两节与「补充材料图表排版」？`,
    verifyEstimate: '约 10 秒',
    summary: '已定位论文两处章节，并顺带发现同项目「补充材料图表排版」需同步增补高温曲线。',
    crossSourceSummary: `已交叉核对 ${sourceCount} 个外部来源（${connectedNames}，共 ${totalItems} 条）：锁定高温衰减反例，联动定位 2 处论文章节与 1 个关联图表任务。`,
    sourceNode: {
      id: 'src',
      title: sourceTitle,
      detail: sourceDetail,
    },
    triggeredRule: {
      id: hasDecayReversal ? 'reversalOnly' : 'empiricalOnly',
      title: hasDecayReversal
        ? reversalOnly
          ? '满 3 批独立电芯'
          : '有 1 批衰减就提醒'
        : hasNoteImpact && !hasPaperImpact
          ? '导师组会确认'
          : firedByUnverifiedPaper
            ? '包含未公开预印本'
            : '发现公开数据论文',
      quote: hasDecayReversal
        ? '按独立电芯批次统计，同批复测只计 1 批'
        : '出现附公开数据的论文或导师确认时提醒',
    },
    impacts: [
      {
        id: 'results',
        kind: 'doc',
        sourceTabId: impactTabIds[0] || 'lablog',
        docTitle: docs.results.docTitle,
        section: docs.results.section,
        deltaBefore: '宽温域具备优异长循环稳定性',
        deltaAfter: hasDecayReversal
          ? `限定 25°C 常温，补充 ${decayCount} 批 60°C 衰减`
          : '收窄宽温域结论，标注高温风险',
        oldText: docs.results.text,
        proposedText: proposedResults,
      },
      {
        id: 'related',
        kind: 'doc',
        sourceTabId: hasPaperImpact ? 'arxiv' : impactTabIds[0] || 'lablog',
        docTitle: docs.related.docTitle,
        section: docs.related.section,
        deltaBefore: '尚缺乏 60°C 高温公开实测对比',
        deltaAfter: hasPaperImpact
          ? firedByUnverifiedPaper
            ? '提及预印本待核实数据'
            : '补充 Joule 2026 高温实测对照'
          : '补充高温界面阻抗演化局限',
        oldText: docs.related.text,
        proposedText: proposedRelated,
      },
      {
        id: 'figures',
        kind: 'sibling_task',
        sourceTabId: impactTabIds[0] || 'lablog',
        contextHandoff: hasDecayReversal
          ? `自动传给该任务：${batchList} 高温衰减数据 → 增补 Fig. S2 第 4 栏`
          : `自动传给该任务：60°C 高温风险 → 补充 Fig. S2 对照说明`,
        docTitle: docs.figures.docTitle,
        section: docs.figures.section,
        deltaBefore: 'Fig. S2 仅排 25°C 常温三栏',
        deltaAfter: hasDecayReversal
          ? `增补第 4 栏：${batchList} 高温曲线`
          : '增补 60°C 高温界面对照栏位',
        oldText: docs.figures.text,
        proposedText: proposedFigures,
      },
    ],
    evidenceItems,
  };
}
