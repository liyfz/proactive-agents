import React, { useState, useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  ArrowUpRight,
  ArrowUp,
  Wind,
  Zap,
  Sparkles,
  Globe,
  Lock,
  Maximize2,
  Minimize2,
  Check,
  GitBranch,
} from 'lucide-react';
import { Orb } from './Orb';
import { ImpactGraph } from './components/ImpactGraph';
import {
  SCENARIOS,
  COLORS,
  ORB_THEMES,
  themeStyle,
  createScenarioState,
  evaluateScenario,
} from './scenarios/engine';

/* ==================== 1. CONCISE BEFORE / AFTER TIMELINE ==================== */
const TIMELINE_DATA = {
  passive: {
    caption: '被动模式下，不主动问，Kimi 对窗口外的变化一无所知。',
    beats: [
      { day: '周三', title: '完成研报初稿', desc: '按 Q3 投产、毛利率 23.5% 定稿。', tone: 'neutral' },
      { day: '周四午', title: '常规公告发布', desc: '自己刷网页确认，打断专注。', tone: 'neutral' },
      { day: '周四晚', title: '投产延至 Q4', desc: '关键公告发布，Kimi 毫无反应。', tone: 'missed' },
      { day: '周五晨', title: '会前临时翻车', desc: '模型与估值对标全部过时。', tone: 'missed' },
    ],
  },
  proactive: {
    caption: 'Agent 留在外部应用边缘帮看：常规静默归档，关键变化主动提醒。',
    beats: [
      { day: '周三', title: '拖球授权单页', desc: '小球驻留右侧 Chrome 边缘。', tone: 'blue' },
      { day: '周四午', title: '常规公告闪绿', desc: '自动写进「实时资料备忘」，零打扰。', tone: 'green' },
      { day: '周四晚', title: '关键变化亮红', desc: '双端变红，顺带标出紫色关联任务。', tone: 'red' },
      { day: '周五晨', title: '窗内 10 秒改稿', desc: '左右对照确认 3 处，随时可撤销。', tone: 'green' },
    ],
  },
};

function BeforeAfterTimeline() {
  const [mode, setMode] = useState('proactive');
  const current = TIMELINE_DATA[mode];

  return (
    <div className="sc-stage sc-stage-pad" data-micro="timeline">
      <div className="ba-head">
        <div className="ba-toggle" role="tablist" aria-label="对比模式">
          <button type="button" role="tab" aria-selected={mode === 'passive'} onClick={() => setMode('passive')}>
            传统被动问答
          </button>
          <button type="button" role="tab" aria-selected={mode === 'proactive'} onClick={() => setMode('proactive')}>
            Personal Agent
          </button>
        </div>
        <p className="ba-caption">{current.caption}</p>
      </div>

      <div className="ba-grid">
        {current.beats.map((b, i) => (
          <div key={`${mode}-${i}`} className={`ba-card tone-${b.tone}`}>
            <div className="ba-card-top">
              <span className="ba-dot" />
              <time>{b.day}</time>
            </div>
            <h4>{b.title}</h4>
            <p>{b.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ==================== 2. MICRO-DEMO 01: 120PX AMBIENT ORB PLAYGROUND ==================== */
function OrbPlayground() {
  const [theme, setTheme] = useState('winter');
  const [urgent, setUrgent] = useState(false);
  const [color, setColor] = useState('blue');
  const [shiverNonce, setShiverNonce] = useState(0);

  const orbState = urgent ? 'urgent' : 'idle';
  const arenaMood = urgent ? 'urgent' : theme;
  const statusLine = urgent
    ? '遇事秒醒：立刻收起困意，切为高对比星星眼提醒。'
    : theme === 'winter'
      ? '冬日微雪：眼神追随鼠标，每隔几秒轻抖掉头上积雪。'
      : theme === 'christmas'
        ? '圣诞限定：贴合球顶的立体绒帽与晃动毛球。'
        : theme === 'night'
          ? '深夜模式：半眯眼周期性打哈欠——点右侧开关看它秒醒。'
          : '纯净日常：柔光半透光晕与 Q 弹果冻呼吸。';

  return (
    <div className="sc-stage sc-micro-stage" data-micro="orb">
      <div className={`micro-orb-arena mood-${arenaMood}`}>
        {arenaMood === 'winter' && (
          <div className="arena-snow" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
          </div>
        )}
        {arenaMood === 'night' && (
          <div className="arena-stars" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
            <i />
          </div>
        )}
        <div
          className={`micro-orb-halo ${urgent ? 'is-urgent' : ''}`}
          style={{ cursor: theme === 'winter' && !urgent ? 'pointer' : 'default' }}
          title={theme === 'winter' && !urgent ? '点击小球立刻抖掉积雪' : undefined}
          onClick={() => {
            if (theme === 'winter' && !urgent) setShiverNonce((n) => n + 1);
          }}
        >
          <Orb
            size={122}
            state={orbState}
            color={color}
            theme={theme}
            shiverNonce={shiverNonce}
            trackCursor={true}
          />
        </div>
        <p className="micro-orb-status">{statusLine}</p>
      </div>

      <div className="micro-controls">
        <div className="micro-ctrl-group">
          <span className="micro-ctrl-label">随境外观</span>
          <div className="micro-pills">
            {ORB_THEMES.filter((t) => t.id !== 'auto').map((t) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={theme === t.id}
                onClick={() => {
                  setTheme(t.id);
                  setUrgent(false);
                }}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="micro-ctrl-group">
          <div className="micro-pills">
            {theme === 'winter' && !urgent && (
              <button
                type="button"
                className="micro-action-btn"
                onClick={() => setShiverNonce((n) => n + 1)}
              >
                <Wind size={13} /> 抖雪
              </button>
            )}
            <button
              type="button"
              className={`micro-urgent-btn ${urgent ? 'on' : ''}`}
              aria-pressed={urgent}
              onClick={() => setUrgent((v) => !v)}
            >
              <Zap size={13} /> {urgent ? '恢复待机' : '模拟突发变化'}
            </button>
          </div>
        </div>

        <div className="micro-ctrl-group">
          <div className="micro-color-dots">
            {COLORS.map((c) => (
              <button
                key={c.key}
                type="button"
                title={c.name}
                aria-label={c.name}
                aria-pressed={color === c.key}
                style={{ background: c.mid }}
                onClick={() => setColor(c.key)}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ==================== 3. MICRO-DEMO 02: SIGNAL & EDGE GLOW SANDBOX ==================== */
function SignalSandbox() {
  const [simState, setSimState] = useState('working');

  const memoCount = simState === 'working' ? 2 : simState === 'updated' ? 3 : 4;
  const edgeText =
    simState === 'working'
      ? 'Kimi 正在帮看这个网页'
      : simState === 'updated'
        ? '有新内容，暂不影响原稿'
        : '发现关键变化 · ← 去左侧核对';
  const orbState = simState === 'urgent' ? 'urgent' : simState === 'updated' ? 'updated' : 'working';

  return (
    <div className="sc-stage sc-micro-stage" data-micro="signals">
      <div className="signal-duo">
        <div className="signal-card-box kimi-slice">
          <div className="slice-eyebrow">Kimi 侧栏</div>
          <div className="slice-memo">
            <Sparkles size={13} />
            <span>实时资料备忘</span>
            <em key={memoCount} className="slice-memo-pill">
              自动·{memoCount}
            </em>
          </div>
          <div className={`slice-task st-${simState}`}>
            <span className="slice-dot blue blink" />
            <span className="slice-name">星澜智造深度研报</span>
            {simState === 'updated' && <em className="slice-tag green">已记</em>}
            {simState === 'urgent' && <em className="slice-tag red">待确认</em>}
          </div>
          <div className={`slice-task ${simState === 'urgent' ? 'st-ripple' : ''}`}>
            <span className="slice-dot purple" />
            <span className="slice-name">同业估值对标</span>
            {simState === 'urgent' && <em className="slice-tag purple">待联动</em>}
          </div>
        </div>

        <div className={`signal-card-box ext-slice edge-${simState}`}>
          <div className="slice-ext-bar">
            <Globe size={12} />
            <span>Chrome 公告</span>
            <span className="slice-url">
              <Lock size={10} /> cninfo.com.cn/xinglan
            </span>
          </div>
          <div className="slice-ext-body">
            <div className={`slice-feed-item ${simState === 'urgent' ? 'hot' : ''}`}>
              <b>
                {simState === 'working'
                  ? '股东大会法律意见书备案完成'
                  : simState === 'updated'
                    ? '新增 · 变更证券事务代表公告'
                    : '新公告 · 海外二期量产延至 Q4'}
              </b>
              <p>
                {simState === 'working'
                  ? '常规披露，与原假设一致。'
                  : simState === 'updated'
                    ? '不影响排期报价，已自动写入备忘。'
                    : '动摇盈利假设，双端同步亮红提醒。'}
              </p>
            </div>
            <div className={`slice-edge-pill st-${simState}`}>
              <Orb size={28} state={orbState} color="blue" theme="winter" trackCursor={false} />
              <span>{edgeText}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="micro-controls center">
        <div className="micro-pills">
          <button type="button" aria-pressed={simState === 'working'} onClick={() => setSimState('working')}>
            ① 帮看中（蓝光）
          </button>
          <button type="button" aria-pressed={simState === 'updated'} onClick={() => setSimState('updated')}>
            ② 常规公告（绿光归档）
          </button>
          <button type="button" aria-pressed={simState === 'urgent'} onClick={() => setSimState('urgent')}>
            ③ 投产延期（红光联动）
          </button>
        </div>
      </div>
    </div>
  );
}

/* ==================== 4. MICRO-DEMO 03: REAL 3-NODE IMPACT GRAPH ==================== */
function buildSampleEvaluation(scenarioId) {
  const st = createScenarioState(scenarioId);
  if (scenarioId === 'investing') {
    const ann = {
      ...st.external.announcements,
      capacityWindow: 'Q4',
      items: [
        { id: 'demo-imp', time: '21:05', ...SCENARIOS.investing.simulations.announcements.impactItem },
        ...st.external.announcements.items,
      ],
    };
    return evaluateScenario({
      ...st,
      connected: { announcements: { snapshot: ann, live: true } },
    });
  }
  const entries = [
    ...SCENARIOS.research.simulations.lablog.impactEntries.map((e, i) => ({ id: `demo-r-${i}`, ...e })),
    ...st.external.lablog.entries,
  ];
  return evaluateScenario({
    ...st,
    connected: { lablog: { snapshot: { entries }, live: true } },
  });
}

function ImpactGraphSandbox() {
  const [scn, setScn] = useState('investing');
  const evaluation = buildSampleEvaluation(scn);
  const [selectedIds, setSelectedIds] = useState(() =>
    Object.fromEntries(evaluation.impacts.map((imp) => [imp.id, true])),
  );

  useEffect(() => {
    setSelectedIds(Object.fromEntries(evaluation.impacts.map((imp) => [imp.id, true])));
  }, [scn]);

  const count = evaluation.impacts.filter((imp) => selectedIds[imp.id]).length;
  const siblingItem = evaluation.impacts.find((imp) => imp.kind === 'sibling_task');
  const siblingOn = siblingItem ? Boolean(selectedIds[siblingItem.id]) : false;

  return (
    <div className="sc-stage sc-micro-stage" data-micro="graph">
      <div className="micro-graph-head">
        <div className="micro-pills">
          <button type="button" aria-pressed={scn === 'investing'} onClick={() => setScn('investing')}>
            投资研究
          </button>
          <button type="button" aria-pressed={scn === 'research'} onClick={() => setScn('research')}>
            固态电池科研
          </button>
        </div>
        <span className="micro-graph-tip">点击右侧任意卡片，体验逐项排除</span>
      </div>

      <div className="micro-graph-wrap" style={themeStyle(COLORS[0])}>
        <ImpactGraph
          evaluation={evaluation}
          selectedIds={selectedIds}
          onToggleImpact={(id) => setSelectedIds((prev) => ({ ...prev, [id]: !prev[id] }))}
        />
      </div>

      <div className="micro-graph-foot">
        <span className="micro-graph-summary">
          <GitBranch size={13} />
          {count === 0
            ? '全部保留原稿。'
            : siblingOn
              ? `更新 ${count} 处，并同步关联任务「${siblingItem.docTitle}」。`
              : `仅更新 ${count} 处正式文档，关联任务暂不同步。`}
        </span>
        <span className={`micro-graph-cta ${count === 0 ? 'disabled' : ''}`}>
          <Check size={14} /> 确认更新（{count} 处）
        </span>
      </div>
    </div>
  );
}

/* ==================== 5. 3 STREAMLINED CHAPTERS WITH CONTINUOUS SILKY CAMERA RIG ==================== */
const CHAPTER_FLOWS = [
  {
    id: 'flow-a',
    eyebrow: 'A · 唤醒与外部驻留',
    question: '怎么定好边界，并让 Agent 留在外部软件里？',
    rationale: '左滑卡片用大白话设好提醒条件，再把小球拖到右侧网页、文档或文件夹——只看那一页，普通变化自动写进备忘。',
    steps: [
      {
        title: '左滑蓝光激活，大白话设边界',
        desc: '就地选好可看资料、自动记备忘与三档提醒方式。',
        img: './qa/v2/02-activate-bulge.png',
        camera: { scale: 1.38, x: 9, y: -9 },
      },
      {
        title: '拖球到外部应用，落点即权限',
        desc: '明确只看当前网页、协作文档或文件夹，不越权。',
        img: './qa/v2/03-drag-scope.png',
        camera: { scale: 1.28, x: -11, y: 0 },
      },
      {
        title: '常规更新闪绿，自动记进备忘',
        desc: '切去并行任务后收到人事公告，双端变绿不打扰。',
        img: './qa/v2/04-quiet-green.png',
        camera: { scale: 1.0, x: 0, y: 0 },
      },
      {
        title: '「实时资料备忘」随输入自动增长',
        desc: '点开项目文档即可看到跨源归类与自动核对记录。',
        img: './qa/v2/12-auto-memo.png',
        camera: { scale: 1.34, x: 10, y: 1 },
      },
    ],
  },
  {
    id: 'flow-b',
    eyebrow: 'B · 窗内对照与双任务联动',
    question: '发现结论冲突后，人如何可控决策？',
    rationale: '核对抽屉留在 Kimi 窗口内部滑出，右侧原文全程可见；三节点图谱同步联动同项目紫色关联任务。',
    steps: [
      {
        title: '关键变化双端亮红，标出待联动',
        desc: '投产延期公告到达，外部边缘与侧栏同步变红提醒。',
        img: './qa/v2/05-urgent-red-peek.png',
        camera: { scale: 1.0, x: 0, y: 0 },
      },
      {
        title: '抽屉留在 Kimi 窗内，左右对照原文',
        desc: '不再从电脑边缘弹出，边看右侧 Chrome 公告边改稿。',
        img: './qa/v2/06-decision-graph.png',
        camera: { scale: 1.0, x: 0, y: 0 },
      },
      {
        title: '三节点图谱 + 可编辑 Diff，随时撤销',
        desc: '一次勾选 2 份正式文档与紫色「同业估值对标」。',
        img: './qa/v2/06-decision-graph.png',
        camera: { scale: 1.4, x: 10, y: 7 },
      },
    ],
  },
  {
    id: 'flow-c',
    eyebrow: 'C · 跨领域验证（固态电池科研）',
    question: '换到理工科研场景，同一套机制还成立吗？',
    rationale: '自动监测 Finder 本地 .csv 实验文件、Chrome arXiv 新论文与 Obsidian 组会笔记，满 3 批独立电芯 60°C 衰减自动联动论文与图表。',
    steps: [
      {
        title: 'Finder 实验数据 + arXiv + 组会笔记',
        desc: '以真实本地路径展示 .csv 测试文件入库，零套娃混淆。',
        img: './qa/v2/07-research-start.png',
        camera: { scale: 1.32, x: -11, y: 1 },
      },
      {
        title: '凑齐 3 批独立电芯，红光一键核对',
        desc: '同批次复测静默变绿，B07/B11 新文件入库触发提醒。',
        img: './qa/v2/08-research-decision.png',
        camera: { scale: 1.0, x: 0, y: 0 },
      },
      {
        title: '正文两节与补充材料图表同步联动',
        desc: '三节点图谱联动 Section 4、Section 2 与 Fig. S2。',
        img: './qa/v2/08-research-decision.png',
        camera: { scale: 1.4, x: 10, y: 7 },
      },
    ],
  },
];

function ChapterFlowStage({ flow }) {
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [zoomEnabled, setZoomEnabled] = useState(true);
  const [inView, setInView] = useState(false);
  const hostRef = useRef(null);
  const step = flow.steps[idx];

  // Deduplicate images so every layer stays mounted inside the single continuous camera rig
  const uniqueImgs = Array.from(new Set(flow.steps.map((s) => s.img)));

  useEffect(() => {
    const el = hostRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => setInView(Boolean(entries[0]?.isIntersecting)),
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!playing || !inView) return;
    const t = window.setTimeout(() => {
      setIdx((cur) => (cur + 1) % flow.steps.length);
    }, 4600);
    return () => clearTimeout(t);
  }, [idx, playing, inView, flow.steps.length]);

  const cam = zoomEnabled ? step.camera : { scale: 1, x: 0, y: 0 };

  return (
    <section className="sc-chapter" id={flow.id} ref={hostRef}>
      <div className="sc-prose">
        <div className="sc-eyebrow">{flow.eyebrow}</div>
        <h2 className="sc-h2">{flow.question}</h2>
        <p className="sc-body">{flow.rationale}</p>
      </div>

      <figure className="sc-figure">
        <div className="sc-stage flow-stage">
          <div className="flow-left">
            <div className="flow-steps">
              {flow.steps.map((s, i) => {
                const active = i === idx;
                return (
                  <button
                    key={s.title}
                    type="button"
                    className={`flow-step-card ${active ? 'active' : ''}`}
                    aria-pressed={active}
                    onClick={() => {
                      setIdx(i);
                      setPlaying(false);
                    }}
                  >
                    <div className="flow-step-row">
                      <span className="flow-num">{i + 1}</span>
                      <span className="flow-step-title">{s.title}</span>
                    </div>
                    {active && (
                      <>
                        <p className="flow-step-desc">{s.desc}</p>
                        {playing && inView && <span key={`${flow.id}-${idx}`} className="flow-step-bar" />}
                      </>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flow-controls">
              <button type="button" className="sc-dark-pill" onClick={() => setPlaying((p) => !p)}>
                {playing ? <Pause size={12} /> : <Play size={12} />}
                <span>{playing ? '暂停' : '自动播放'}</span>
              </button>
              <button
                type="button"
                className="flow-zoom-btn"
                onClick={() => setZoomEnabled((z) => !z)}
              >
                {zoomEnabled ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
                <span>{zoomEnabled ? '柔和运镜' : '全景'}</span>
              </button>
            </div>
          </div>

          {/* Continuous Single Camera Rig + Silky Cross-Dissolve Layers (ZERO Jump!) */}
          <div className="flow-right">
            <div className="camera-viewport">
              <div
                className="camera-rig"
                style={{
                  transform: `scale(${cam.scale}) translate3d(${cam.x}%, ${cam.y}%, 0)`,
                }}
              >
                {uniqueImgs.map((src) => (
                  <img
                    key={src}
                    src={src}
                    alt={flow.question}
                    className={`camera-layer ${src === step.img ? 'visible' : ''}`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        <figcaption className="sc-figcap">
          <button
            type="button"
            className="sc-link"
            onClick={() => {
              setIdx(0);
              setPlaying(true);
            }}
          >
            重播本节
          </button>
          <span className="sc-sep">·</span>
          <a
            className="sc-link"
            href={flow.id === 'flow-c' ? './#research' : './'}
            target="_blank"
            rel="noreferrer"
          >
            在新标签页亲自体验
          </a>
        </figcaption>
      </figure>
    </section>
  );
}

/* ==================== MAIN SHOWCASE PAGE ==================== */
const HERO_STEPS = [
  { id: 1, label: '左滑卡片让 Kimi 帮盯' },
  { id: 2, label: '拖小球到右侧外部应用' },
  { id: 3, label: '模拟常规与关键变化' },
  { id: 4, label: '在窗内左右对照更新' },
];

export function Showcase() {
  const [heroKey, setHeroKey] = useState(0);
  const [heroScenario, setHeroScenario] = useState('investing');
  const [heroStep, setHeroStep] = useState(0);
  const [heroDone, setHeroDone] = useState({ 1: false, 2: false, 3: false, 4: false });
  const iframeRef = useRef(null);
  const iframeSrc = heroScenario === 'research' ? './#research' : './';

  useEffect(() => {
    const onMsg = (e) => {
      if (e.data?.type === 'kimi-state-sync') {
        setHeroStep(e.data.activeStep || 0);
        if (e.data.done) setHeroDone(e.data.done);
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, []);

  function jumpHeroStep(stepId) {
    setHeroStep(stepId);
    iframeRef.current?.contentWindow?.postMessage({ type: 'kimi-hero-step', step: stepId }, '*');
  }

  function resetHero(nextScenario) {
    if (nextScenario) setHeroScenario(nextScenario);
    setHeroStep(0);
    setHeroDone({ 1: false, 2: false, 3: false, 4: false });
    setHeroKey((k) => k + 1);
  }

  return (
    <div className="sc-root">
      <header className="sc-header">
        <div className="sc-page sc-header-in">
          <a href="#top" className="sc-brand">
            Kimi Work
          </a>
          <nav className="sc-nav">
            <a href="#why" className="sc-nav-link">
              对比
            </a>
            <a href="#micro" className="sc-nav-link">
              微体验
            </a>
            <a href="#flow-a" className="sc-nav-link">
              核心流程
            </a>
            <a href="#next" className="sc-nav-link">
              取舍与验证
            </a>
            <a href="./" target="_blank" rel="noreferrer" className="sc-nav-cta">
              全屏原型 <ArrowUpRight size={13} />
            </a>
          </nav>
        </div>
      </header>

      <main id="top" className="sc-page">
        {/* HERO */}
        <section className="sc-hero">
          <div className="sc-eyebrow">PRODUCT DESIGN · KIMI WORK PERSONAL AGENT · 2026</div>
          <div className="sc-hero-row">
            <h1 className="sc-h1">Kimi Work Personal Agent</h1>
            <div className="sc-hero-links">
              <a href="./" target="_blank" rel="noreferrer" className="sc-link strong">
                全屏打开原型
              </a>
              <a href="./#research" target="_blank" rel="noreferrer" className="sc-link">
                科研场景直达
              </a>
            </div>
          </div>
          <p className="sc-hero-lead">
            把 Kimi 从被动问答的对话框，变成留在浏览器、文档与文件夹边缘持续帮看、自动整理、只在关键时刻叫你的协作者。
          </p>

          <figure className="sc-figure">
            <div className="sc-stage hero-stage">
              <div className="hero-embed-shell">
                <iframe
                  ref={iframeRef}
                  key={`${heroKey}-${heroScenario}`}
                  src={iframeSrc}
                  title="Kimi Work Personal Agent 可交互原型"
                  className="hero-iframe"
                />
              </div>
              <div className="hero-stepper" role="group" aria-label="快捷体验步骤">
                {HERO_STEPS.map((st) => {
                  const isActive = heroStep === st.id;
                  const isDone = Boolean(heroDone[st.id]) && !isActive;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      className={`hero-step-btn ${isActive ? 'active' : ''} ${isDone ? 'done' : ''}`}
                      aria-current={isActive ? 'step' : undefined}
                      onClick={() => jumpHeroStep(st.id)}
                    >
                      <span className="hero-step-badge">{isDone ? <Check size={11} /> : st.id}</span>
                      <span className="hero-step-label">{st.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <figcaption className="sc-figcap">
              <button type="button" className="sc-link" onClick={() => resetHero()}>
                <RotateCcw size={12} /> 重置原型
              </button>
              <span className="sc-sep">·</span>
              <button
                type="button"
                className="sc-link"
                onClick={() => resetHero(heroScenario === 'investing' ? 'research' : 'investing')}
              >
                切换「{heroScenario === 'investing' ? '固态电池科研' : '星澜智造投研'}」
              </button>
              <span className="sc-sep">·</span>
              <a href={iframeSrc} target="_blank" rel="noreferrer" className="sc-link">
                全屏体验
              </a>
            </figcaption>
          </figure>
        </section>

        {/* SECTION 1: WHY PROACTIVE */}
        <section className="sc-section" id="why">
          <div className="sc-prose">
            <div className="sc-eyebrow">CONTEXT</div>
            <h2 className="sc-h2">结论写在文档里，变化发生在窗口外</h2>
            <p className="sc-body">
              长程工作中，新公告、实验数据和论文持续落在外部软件里。被动等提问会漏风险，高频弹窗又会变打扰。
            </p>
          </div>

          <BeforeAfterTimeline />

          <dl className="sc-metrics-4">
            <div>
              <dt>读取权限</dt>
              <dd>拖到哪页就只看哪页</dd>
            </div>
            <div>
              <dt>常规变化</dt>
              <dd>自动写进「实时资料备忘」</dd>
            </div>
            <div>
              <dt>主动提醒</dt>
              <dd>动摇结论时双端亮红</dd>
            </div>
            <div>
              <dt>正式文档</dt>
              <dd>改前必问，一键撤销</dd>
            </div>
          </dl>

          <blockquote className="sc-quote sc-prose">
            “好的工作 Agent 不是让聊天框更吵，而是把外界变化安静归位，只在结论真的动摇时轻轻叫你。”
          </blockquote>
        </section>

        {/* SECTION 2: THREE PLAYABLE MICRO-DEMOS */}
        <section className="sc-section" id="micro">
          <div className="sc-prose">
            <div className="sc-eyebrow">INTERACTION CRAFT</div>
            <h2 className="sc-h2">三个可以直接动手试的细节</h2>
          </div>

          <div className="sc-micro-block">
            <div className="sc-prose">
              <h3 className="sc-h3">01 · 待机随境，遇事秒醒的小球</h3>
              <p className="sc-body-sm">平时贴合季节与作息陪伴，出现关键变化立刻清醒切星星眼。</p>
            </div>
            <OrbPlayground />
          </div>

          <div className="sc-micro-block">
            <div className="sc-prose">
              <h3 className="sc-h3">02 · 身份与状态解耦，同步外部边缘高光</h3>
              <p className="sc-body-sm">圆点区分任务，绿/红字表达状态，并与右侧外部窗口边框联动。</p>
            </div>
            <SignalSandbox />
          </div>

          <div className="sc-micro-block">
            <div className="sc-prose">
              <h3 className="sc-h3">03 · 三节点图谱：正式文档与关联任务一次勾选</h3>
              <p className="sc-body-sm">收敛为「来源 → 条件 → 影响」，同步识别同项目紫色关联任务。</p>
            </div>
            <ImpactGraphSandbox />
          </div>
        </section>

        {/* SECTION 3: 3 STREAMLINED CHAPTER FLOWS */}
        <section className="sc-section">
          <div className="sc-prose" style={{ marginBottom: 48 }}>
            <div className="sc-eyebrow">THE DESIGN</div>
            <h2 className="sc-h2">完整交互流程拆解</h2>
          </div>

          {CHAPTER_FLOWS.map((flow) => (
            <ChapterFlowStage key={flow.id} flow={flow} />
          ))}
        </section>

        {/* SECTION 4: CONCISE TRADE-OFFS & WHAT I'D TEST NEXT */}
        <section className="sc-section" id="next">
          <div className="sc-prose">
            <div className="sc-eyebrow">TRADE-OFFS &amp; NEXT</div>
            <h2 className="sc-h2">设计取舍与下一步验证</h2>
          </div>

          <div className="sc-hairline-list">
            <div className="sc-hl-row">
              <h3>把自动化显性化，把写入权留给人</h3>
              <p>用左侧自动增长的「实时资料备忘」让归档与交叉核对一眼可见；正式文档与关联任务改前必问。</p>
            </div>
            <div className="sc-hl-row">
              <h3>抽屉留在 Kimi 窗内，不盖住右窗</h3>
              <p>所有核对与权限面板从 Kimi 内部滑出，右侧外部应用全程可见，真正实现左右对照。</p>
            </div>
            <div className="sc-hl-row">
              <h3>用大白话替代设计师术语</h3>
              <p>去掉「仅变绿记录」「探头」等内部词，改用「只默默记下」「影响结论时提醒我」。</p>
            </div>
          </div>

          <dl className="sc-metrics-3">
            <div>
              <dt>01 · 高风险召回率（Recall）</dt>
              <dd>用真实历史公告与实验脏数据构建评测集，优先保证关键反例不漏报。</dd>
            </div>
            <div>
              <dt>02 · 降噪比与 Token 成本</dt>
              <dd>轻量初筛 + 长上下文精核对两阶段调度，追踪两周后的静默备忘回访率与关闭率。</dd>
            </div>
            <div>
              <dt>03 · 单页授权理解度</dt>
              <dd>对首次用户实测：拖球松手前能否准确预测读取范围，并清晰区分暂停与移出。</dd>
            </div>
          </dl>
        </section>

        <footer className="sc-footer">
          <div className="sc-footer-left">
            <span>Kimi Work Personal Agent · 交互式产品设计展示（案例数据均为虚构示例）</span>
          </div>
          <div className="sc-footer-right">
            <a href="./" target="_blank" rel="noreferrer" className="sc-link">
              全屏打开原型
            </a>
            <button
              type="button"
              className="sc-link"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            >
              回到顶部 <ArrowUp size={12} />
            </button>
          </div>
        </footer>
      </main>
    </div>
  );
}
