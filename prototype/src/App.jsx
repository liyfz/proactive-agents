import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Monitor,
  MessageCircleMore,
  PanelLeft,
  Folder,
  FolderOpen,
  FileText,
  FileSpreadsheet,
  Globe,
  BookOpen,
  Plus,
  ChevronDown,
  ChevronRight,
  ArrowRight,
  ArrowLeft,
  ArrowUp,
  Play,
  Pause,
  RotateCcw,
  Info,
  ShieldCheck,
  History,
  Check,
  Undo2,
  TrendingUp,
  FlaskConical,
  Link2,
  X,
  BellOff,
  Columns2,
  MoveLeft,
  Sparkles,
  GitBranch,
} from 'lucide-react';
import {
  SCENARIOS,
  COLORS,
  ORB_THEMES,
  ALERT_LEVELS,
  themeStyle,
  createScenarioState,
  evaluateScenario,
} from './scenarios/engine';
import { Orb } from './Orb';
import { PersonalRulesBar } from './components/PersonalRulesBar';
import { ExternalWindow, WindowLights } from './components/ExternalWindow';
import { ReviewDrawer } from './components/ReviewDrawer';
import logo from './assets/kimi.webp';

const DRAG_MIME = 'application/x-kimi-personal-agent';

function nowLabel() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function openDetachedWindow(title) {
  const left = window.screenX + Math.max(0, window.outerWidth - 560);
  const top = window.screenY + 70;
  const w = window.open('', '_blank', `popup,width=540,height=720,left=${left},top=${top}`);
  if (!w) return null;
  const doc = w.document;
  doc.title = title;
  doc.documentElement.lang = 'zh-CN';
  for (const style of document.querySelectorAll('style,link[rel=stylesheet]')) {
    doc.head.appendChild(style.cloneNode(true));
  }
  const host = doc.createElement('div');
  host.id = 'detached-root';
  doc.body.appendChild(host);
  return { w, host };
}

function TaskColorPicker({ taskIdx, palette, onPick, orbTheme, onPickTheme }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const dismiss = (e) => {
      if (!ref.current?.contains(e.target)) setOpen(false);
    };
    const esc = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('keydown', esc);
    };
  }, []);

  const current = palette[taskIdx];
  return (
    <div className="color-picker" ref={ref}>
      <button
        type="button"
        className="color-btn"
        data-orb-picker
        aria-expanded={open}
        aria-label="切换小球颜色与随境外观"
        title="切换小球颜色与随境外观"
        onClick={() => setOpen((v) => !v)}
      >
        <Orb size={22} color={COLORS[current].key} theme={orbTheme} trackCursor={false} />
        <ChevronDown size={13} />
      </button>
      {open && (
        <div className="color-popover" data-orb-popover>
          <h4>任务颜色</h4>
          <div className="color-grid">
            {COLORS.map((c, idx) => (
              <button
                key={c.name}
                type="button"
                style={themeStyle(c)}
                aria-pressed={idx === current}
                onClick={() => onPick(taskIdx, idx)}
              >
                <Orb size={24} color={c.key} theme="clear" trackCursor={false} />
                <span>{c.name}</span>
              </button>
            ))}
          </div>

          <h4 style={{ marginTop: 10 }}>随境外观（待机展示，工作时秒醒）</h4>
          <div className="theme-grid">
            {ORB_THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                data-theme-pick={t.id}
                aria-pressed={orbTheme === t.id}
                title={t.desc}
                onClick={() => onPickTheme(t.id)}
              >
                <span>{t.label}</span>
              </button>
            ))}
          </div>
          <p>颜色只区分不同任务；随境外观可贴合天气、节日与夜晚作息。</p>
        </div>
      )}
    </div>
  );
}

function DraggableOrb({
  size = 48,
  state = 'peek',
  color = 'blue',
  theme = 'winter',
  dragging,
  onDragState,
  onHot,
  onLand,
  onHoverTab,
  onClickAction,
  ariaLabel = '拖动蓝色小球到右侧窗口',
  title = '拖到右侧外部应用即可让 Kimi 帮看那一页，或点击直接连接',
  className = '',
  dataAttr = 'agent-ball',
}) {
  const touchRef = useRef(null);
  const lastDragRef = useRef(0);
  const [ghost, setGhost] = useState(null);

  function clear() {
    setGhost(null);
    touchRef.current = null;
    onDragState(false);
    onHot(false);
  }

  function findTarget(e) {
    return document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-work-window]');
  }

  function onPointerMove(e) {
    const start = touchRef.current;
    if (!start) return;
    if (!start.moved && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 6) return;
    start.moved = true;
    onDragState(true);
    setGhost({ left: e.clientX, top: e.clientY });
    onHot(Boolean(findTarget(e)));
    onHoverTab(e);
  }

  function onPointerUp(e) {
    const start = touchRef.current;
    if (!start) return;
    if (start.moved) {
      lastDragRef.current = Date.now();
      if (findTarget(e)) onLand(e);
    }
    clear();
  }

  const extraProps = dataAttr === 'agent-ball' ? { 'data-agent-ball': true } : {};

  return (
    <>
      <button
        type="button"
        {...extraProps}
        draggable="true"
        className={`drag-orb-btn ${dragging ? 'is-lifted' : ''} ${className}`.trim()}
        aria-label={ariaLabel}
        title={title}
        onDragStart={(e) => {
          e.dataTransfer.setData(DRAG_MIME, 'kimi-task');
          e.dataTransfer.setData('text/plain', 'Kimi Work Task Orb');
          e.dataTransfer.effectAllowed = 'copy';
          const art = e.currentTarget.querySelector('.orb');
          if (art) e.dataTransfer.setDragImage(art, art.offsetWidth / 2, art.offsetHeight / 2);
          onDragState(true);
        }}
        onDragEnd={() => {
          lastDragRef.current = Date.now();
          clear();
        }}
        onPointerDown={(e) => {
          if (e.pointerType !== 'mouse') {
            e.currentTarget.setPointerCapture(e.pointerId);
            touchRef.current = { x: e.clientX, y: e.clientY, moved: false };
          }
        }}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          if (touchRef.current) clear();
        }}
        onClick={(e) => {
          if (!e.detail || Date.now() - lastDragRef.current > 300) onClickAction?.();
        }}
      >
        <Orb size={size} state={dragging ? 'dragging' : state} color={color} theme={theme} />
      </button>
      {ghost &&
        createPortal(
          <div className="drag-ghost" style={ghost}>
            <Orb size={48} state="dragging" color={color} theme={theme} trackCursor={false} />
          </div>,
          document.body,
        )}
    </>
  );
}

export function App() {
  const initialScenario =
    new URLSearchParams(window.location.search).get('scenario') === 'research' ||
    window.location.hash === '#research'
      ? 'research'
      : 'investing';

  const [scenarioId, setScenarioId] = useState(initialScenario);
  const [worlds, setWorlds] = useState(() => ({
    investing: createScenarioState('investing'),
    research: createScenarioState('research'),
  }));
  const [palette, setPalette] = useState([0, 1, 2, 3]);
  const [orbTheme, setOrbTheme] = useState('winter'); // Default: 冬日微雪 (occasional shiver)
  const [drawer, setDrawer] = useState('');
  const [railOpen, setRailOpen] = useState(() => window.innerWidth >= 1100);
  const [dragging, setDragging] = useState(false);
  const [hot, setHot] = useState(false);
  const [workingTab, setWorkingTab] = useState(null);
  const [popup, setPopup] = useState(null);
  const [toast, setToast] = useState('');
  const [whisper, setWhisper] = useState('');
  const [autoDemo, setAutoDemo] = useState(null);
  const [swipeOffset, setSwipeOffset] = useState(0);
  const [composerText, setComposerText] = useState('');
  const [chatExtras, setChatExtras] = useState({ investing: [], research: [] });
  const [memoFlash, setMemoFlash] = useState(false);

  const isEmbedded = typeof window !== 'undefined' && window.self !== window.top;
  const showShowcaseLink = !isEmbedded && typeof window !== 'undefined' && window.location.protocol !== 'file:';

  const swipeStartRef = useRef(null);
  const landingRef = useRef(null);
  const popRef = useRef(null);
  const toastTimer = useRef(0);
  const whisperTimer = useRef(0);
  const demoTimer = useRef(0);
  const memoFlashTimer = useRef(0);
  const prevMemoCountRef = useRef(1);
  const readTimers = useRef({});
  const worldsRef = useRef(worlds);
  worldsRef.current = worlds;

  const autoPlaying = Boolean(autoDemo && !autoDemo.paused);

  const scenario = SCENARIOS[scenarioId];
  const st = worlds[scenarioId];
  const primaryColorObj = COLORS[palette[0]];
  const currentColorObj = COLORS[palette[st.activeTask]];
  const siblingDocId = scenario.tasks[1]?.siblingDocId;

  // Trigger a gentle emerald shimmer on the sidebar Live Memo row whenever a new auto-note lands
  useEffect(() => {
    const len = st.autoNotes.length;
    if (len > prevMemoCountRef.current) {
      setMemoFlash(true);
      clearTimeout(memoFlashTimer.current);
      memoFlashTimer.current = setTimeout(() => setMemoFlash(false), 950);
    }
    prevMemoCountRef.current = len;
  }, [st.autoNotes.length, scenarioId]);

  function handleComposerSend(customPrompt) {
    const q = (customPrompt ?? composerText).trim();
    if (!q) return;
    setComposerText('');
    const connList = Object.keys(st.connected).map((k) => {
      const tm = scenario.tabs.find((t) => t.id === k);
      return tm ? `${tm.appName} ${tm.label}` : k;
    });
    let reply = '';
    if (st.evaluation?.status === 'impact') {
      reply = `目前已从 ${connList.join('、')} 检测到关键变化：「${st.evaluation.headline}」。受影响的正式文档与同项目「${scenario.tasks[1].name}」修改建议已经准备好，点击上方卡片即可在窗内对照确认。`;
    } else if (connList.length > 0) {
      reply = `${st.evaluation?.crossSourceSummary || `已接入 ${connList.join('、')}，共自动整理 ${st.autoNotes.length} 条进「实时资料备忘」。`} 目前核心假设仍稳固，有关键变化时会立刻提醒你。`;
    } else {
      reply = `目前我已记住底稿里的核心假设，尚未连接右侧外部资料。你可以直接把卡片旁的冬雪小球拖到右侧 ${scenario.tabs.map((t) => t.appName).join(' / ')}，我就会自动帮你盯着新动态。`;
    }
    setChatExtras((prev) => ({
      ...prev,
      [scenarioId]: [...(prev[scenarioId] || []), { id: `q-${Date.now()}`, q, a: reply }],
    }));
  }

  function patchWorld(targetId, updater) {
    setWorlds((prev) => ({
      ...prev,
      [targetId]: typeof updater === 'function' ? updater(prev[targetId]) : { ...prev[targetId], ...updater },
    }));
  }

  function showToast(msg) {
    clearTimeout(toastTimer.current);
    setToast(msg);
    toastTimer.current = setTimeout(() => setToast(''), 3200);
  }

  function showWhisper(msg) {
    clearTimeout(whisperTimer.current);
    setWhisper(msg);
    whisperTimer.current = setTimeout(() => setWhisper(''), 7000);
  }

  function stopAutoDemo() {
    clearTimeout(demoTimer.current);
    demoTimer.current = 0;
    setAutoDemo(null);
  }

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth < 1060) setRailOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (drawer) setDrawer('');
        setDragging(false);
        setHot(false);
      }
    };
    const onUnload = () => popRef.current?.close();
    window.addEventListener('resize', onResize);
    window.addEventListener('keydown', onKey);
    window.addEventListener('pagehide', onUnload);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pagehide', onUnload);
      stopAutoDemo();
      Object.values(readTimers.current).forEach(clearTimeout);
      onUnload();
    };
  }, [drawer]);

  function switchScenario(nextId) {
    if (nextId === scenarioId) return;
    stopAutoDemo();
    clearTimeout(toastTimer.current);
    setToast('');
    setDrawer('');
    setWhisper('');
    setSwipeOffset(0);
    setScenarioId(nextId);
    try {
      const url = new URL(window.location.href);
      url.hash = nextId;
      window.history.replaceState(null, '', url);
    } catch {
      // ignore offline file URL restrictions
    }
  }

  function paintTask(taskIdx, colorIdx) {
    setPalette((prev) => {
      const next = prev.slice();
      const prevOwner = next.indexOf(colorIdx);
      next[prevOwner] = next[taskIdx];
      next[taskIdx] = colorIdx;
      return next;
    });
  }

  function activateAgent(targetId = scenarioId) {
    setSwipeOffset(0);
    patchWorld(targetId, (cur) => ({
      ...cur,
      agentPhase: cur.agentPhase === 'idle' ? 'configuring' : cur.agentPhase,
    }));
  }

  function startAutonomousWork(targetId = scenarioId) {
    const cur = worldsRef.current[targetId];
    const hasConnected = Object.keys(cur.connected).length > 0;
    const firstTab = cur.activeTab;

    patchWorld(targetId, (prev) => {
      const nextConn = { ...prev.connected };
      for (const key of Object.keys(nextConn)) {
        nextConn[key] = { ...nextConn[key], live: true };
      }
      const logEntry = {
        id: `start-${Date.now()}`,
        time: nowLabel(),
        source: '开始帮我盯着',
        interrupted: false,
        tag: '帮看中',
        outcome: hasConnected
          ? 'Kimi 已开始在后台盯紧你交给它的资料；普通变化自动记进备忘，影响结论时叫你。'
          : 'Kimi 已就绪，把小球拖到右侧网页、文档或文件夹就能自动帮你看。',
      };
      return {
        ...prev,
        agentPhase: 'working',
        connected: nextConn,
        logs: [logEntry, ...prev.logs].slice(0, 20),
      };
    });

    if (!hasConnected) {
      showToast('把小球拖到右侧网页、文档或文件夹即可让 Kimi 帮看');
    }
  }

  function runEvaluation(targetId, nextConnected, opts = {}) {
    const { sourceLabel = '外部资料', appName = '跨源核对', isLiveAuto = false, rulesOverride } = opts;
    patchWorld(targetId, (cur) => {
      const rules = rulesOverride ?? cur.rules;
      const evaluation = evaluateScenario({
        scenarioId: targetId,
        rules,
        connected: nextConnected,
        docs: cur.docs,
        alertLevel: cur.alertLevel,
      });

      if (!evaluation) {
        return {
          ...cur,
          connected: nextConnected,
          evaluation: null,
          pendingCue: false,
          snoozed: false,
          hasQuietUpdate: false,
        };
      }

      const interrupted = evaluation.shouldInterrupt;
      const nextPhase = interrupted
        ? 'intervening'
        : cur.agentPhase === 'idle'
          ? 'working'
          : cur.agentPhase;

      const autoNoteObj =
        cur.autoUpdateNotes
          ? {
              id: `auto-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
              time: nowLabel(),
              source: sourceLabel,
              appName,
              title: interrupted ? evaluation.headline : evaluation.summary,
              action: interrupted ? '已提醒核对' : '已自动归档',
              kind: interrupted ? 'urgent' : 'quiet',
            }
          : null;

      const logEntry = {
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        time: nowLabel(),
        source: sourceLabel,
        interrupted,
        tag:
          evaluation.status === 'impact'
            ? interrupted
              ? '待确认'
              : '已自动记下'
            : interrupted
              ? '有新变化'
              : '已自动归档',
        outcome: evaluation.status === 'impact' ? evaluation.headline : evaluation.summary,
      };

      if (cur.activeTask !== 0 && !interrupted && isLiveAuto) {
        showWhisper(`「${sourceLabel}」有常规新内容，已自动写进「实时资料备忘」，不打扰你。`);
      }

      return {
        ...cur,
        agentPhase: nextPhase,
        rules,
        connected: nextConnected,
        evaluation,
        pendingCue: interrupted,
        hasQuietUpdate: !interrupted ? true : cur.hasQuietUpdate,
        autoNotes: autoNoteObj ? [autoNoteObj, ...cur.autoNotes].slice(0, 12) : cur.autoNotes,
        snoozed: false,
        logs: [logEntry, ...cur.logs].slice(0, 20),
      };
    });
  }

  function readTab(tabId = st.activeTab, customSnapshot, auto = false, targetId = scenarioId, forceLive = false) {
    setDragging(false);
    setHot(false);
    const sc = SCENARIOS[targetId];
    const tabMeta = sc.tabs.find((t) => t.id === tabId);
    const tabLabel = tabMeta?.fullLabel || tabMeta?.label || tabId;
    const appName = tabMeta?.appName || '外部应用';
    clearTimeout(readTimers.current[tabId]);
    setWorkingTab(tabId);
    readTimers.current[tabId] = setTimeout(() => {
      delete readTimers.current[tabId];
      setWorkingTab(null);
      setWorlds((prev) => {
        const cur = prev[targetId];
        const snap = customSnapshot ?? cur.external[tabId];
        const prevConn = cur.connected[tabId];
        const liveFlag = forceLive ? true : prevConn ? prevConn.live : cur.agentPhase === 'working';
        const nextConnected = {
          ...cur.connected,
          [tabId]: {
            snapshot: JSON.parse(JSON.stringify(snap)),
            live: liveFlag,
            lastChecked: nowLabel(),
          },
        };
        const evaluation = evaluateScenario({
          scenarioId: targetId,
          rules: cur.rules,
          connected: nextConnected,
          docs: cur.docs,
          alertLevel: cur.alertLevel,
        });
        const interrupted = Boolean(evaluation?.shouldInterrupt);
        const nextPhase = interrupted
          ? 'intervening'
          : cur.agentPhase === 'configuring'
            ? 'configuring'
            : 'working';

        const autoNoteObj =
          cur.autoUpdateNotes || !auto
            ? {
                id: `auto-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                time: nowLabel(),
                source: tabLabel,
                appName,
                title: interrupted
                  ? `检测到关键变化：${evaluation?.headline}`
                  : auto
                    ? evaluation?.summary || '检测到常规更新，已自动记进备忘。'
                    : `已接入「${appName} · ${tabLabel}」并完成首次核对，原稿暂无需改动。`,
                action: interrupted ? '已提醒核对' : auto ? '已自动归档' : '已自动同步',
                kind: interrupted ? 'urgent' : 'quiet',
              }
            : null;

        const logEntry = {
          id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          time: nowLabel(),
          source: `${appName} · ${tabLabel}`,
          interrupted,
          tag:
            evaluation?.status === 'impact'
              ? interrupted
                ? '待确认'
                : '已自动记下'
              : interrupted
                ? '有新变化'
                : auto
                  ? '已自动归档'
                  : '已同步资料',
          outcome: evaluation?.status === 'impact' ? evaluation.headline : evaluation?.summary || '核对完成。',
        };

        if (auto && !interrupted && cur.activeTask !== 0) {
          showWhisper(`已自动把「${tabLabel}」的常规更新记进「实时资料备忘」，暂不影响原稿。`);
        }

        return {
          ...prev,
          [targetId]: {
            ...cur,
            agentPhase: nextPhase,
            connected: nextConnected,
            evaluation,
            pendingCue: interrupted,
            hasQuietUpdate: auto && !interrupted ? true : cur.hasQuietUpdate,
            autoNotes: autoNoteObj ? [autoNoteObj, ...cur.autoNotes].slice(0, 12) : cur.autoNotes,
            snoozed: false,
            logs: [logEntry, ...cur.logs].slice(0, 20),
          },
        };
      });
    }, auto ? 440 : 480);
  }

  function updateExternal(tabId, nextData, targetId = scenarioId) {
    const curSnapshot = worldsRef.current[targetId];
    const shouldAutoRead = Boolean(curSnapshot.connected[tabId]?.live);
    setWorlds((prev) => {
      const cur = prev[targetId];
      return {
        ...prev,
        [targetId]: {
          ...cur,
          external: { ...cur.external, [tabId]: nextData },
        },
      };
    });
    if (shouldAutoRead) {
      readTab(tabId, nextData, true, targetId);
    } else if (curSnapshot.connected[tabId]) {
      showToast('外部资料有更新（开启「自动盯新变化」会自动帮你核对）');
    }
  }

  function simulateNoise(tabId, targetId = scenarioId) {
    const sc = SCENARIOS[targetId];
    const curWorld = worldsRef.current[targetId];
    const curExt = curWorld.external[tabId];
    let nextData;
    if (targetId === 'investing' && tabId === 'announcements') {
      nextData = {
        ...curExt,
        items: [
          { id: `noise-${Date.now()}`, time: nowLabel(), ...sc.simulations.announcements.noiseItem },
          ...curExt.items,
        ],
      };
    } else if (targetId === 'investing' && tabId === 'supplychain') {
      nextData = {
        ...curExt,
        notes: [
          { id: `noise-${Date.now()}`, time: nowLabel(), ...sc.simulations.supplychain.noiseNote },
          ...curExt.notes,
        ],
      };
    } else if (targetId === 'investing' && tabId === 'folder') {
      nextData = {
        ...curExt,
        files: [
          { id: `noise-${Date.now()}`, time: nowLabel(), ...sc.simulations.folder.noiseFile },
          ...curExt.files,
        ],
      };
    } else if (targetId === 'research' && tabId === 'lablog') {
      nextData = {
        ...curExt,
        entries: [
          ...sc.simulations.lablog.noiseEntries.map((e, i) => ({ id: `noise-${Date.now()}-${i}`, ...e })),
          ...curExt.entries,
        ],
      };
    } else if (targetId === 'research' && tabId === 'arxiv') {
      nextData = {
        ...curExt,
        papers: [{ id: `noise-${Date.now()}`, ...sc.simulations.arxiv.noisePaper }, ...curExt.papers],
      };
    } else {
      nextData = {
        ...curExt,
        items: [
          { id: `noise-${Date.now()}`, time: nowLabel(), ...sc.simulations.notes.noiseItem },
          ...curExt.items,
        ],
      };
    }
    if (!curWorld.connected[tabId]) {
      showToast('先左滑卡片让 Kimi 帮盯，再把小球拖到右侧，就能看它自动整理进备忘');
    }
    updateExternal(tabId, nextData, targetId);
  }

  function simulateImpact(tabId, targetId = scenarioId) {
    const sc = SCENARIOS[targetId];
    const curWorld = worldsRef.current[targetId];
    const curExt = curWorld.external[tabId];
    let nextData;
    if (targetId === 'investing' && tabId === 'announcements') {
      nextData = {
        ...curExt,
        capacityWindow: 'Q4',
        items: [
          { id: `imp-${Date.now()}`, time: nowLabel(), ...sc.simulations.announcements.impactItem },
          ...curExt.items,
        ],
      };
    } else if (targetId === 'investing' && tabId === 'supplychain') {
      nextData = {
        ...curExt,
        notes: [
          { id: `imp-${Date.now()}`, time: nowLabel(), ...sc.simulations.supplychain.impactNote },
          ...curExt.notes,
        ],
      };
    } else if (targetId === 'investing' && tabId === 'folder') {
      nextData = {
        ...curExt,
        files: [
          { id: `imp-${Date.now()}`, time: nowLabel(), ...sc.simulations.folder.impactFile },
          ...curExt.files,
        ],
      };
    } else if (targetId === 'research' && tabId === 'lablog') {
      nextData = {
        ...curExt,
        entries: [
          ...sc.simulations.lablog.impactEntries.map((e, i) => ({ id: `imp-${Date.now()}-${i}`, ...e })),
          ...curExt.entries,
        ],
      };
    } else if (targetId === 'research' && tabId === 'arxiv') {
      nextData = {
        ...curExt,
        papers: [{ id: `imp-${Date.now()}`, ...sc.simulations.arxiv.impactPaper }, ...curExt.papers],
      };
    } else {
      nextData = {
        ...curExt,
        items: [
          { id: `imp-${Date.now()}`, time: nowLabel(), ...sc.simulations.notes.impactItem },
          ...curExt.items,
        ],
      };
    }
    if (!curWorld.connected[tabId]) {
      showToast('外部资料已有关键更新，把左侧小球拖过来即可自动核对');
    }
    updateExternal(tabId, nextData, targetId);
  }

  function toggleLive(tabId) {
    const curConn = st.connected[tabId];
    if (!curConn) return;
    const nextLive = !curConn.live;
    const isStale = JSON.stringify(curConn.snapshot) !== JSON.stringify(st.external[tabId]);
    patchWorld(scenarioId, (cur) => ({
      ...cur,
      agentPhase: nextLive && cur.agentPhase === 'idle' ? 'working' : cur.agentPhase,
      connected: {
        ...cur.connected,
        [tabId]: { ...cur.connected[tabId], live: nextLive },
      },
    }));
    if (nextLive && isStale) {
      readTab(tabId, st.external[tabId], true);
    } else {
      showToast(nextLive ? '已开启自动盯新变化（左侧圆点开始轻闪）' : '已暂停自动盯新变化');
    }
  }

  function removeSource(tabId) {
    clearTimeout(readTimers.current[tabId]);
    const tabMeta = scenario.tabs.find((t) => t.id === tabId);
    const tabLabel = tabMeta?.fullLabel || tabMeta?.label || tabId;
    const nextConnected = { ...st.connected };
    delete nextConnected[tabId];
    runEvaluation(scenarioId, nextConnected, {
      sourceLabel: `已移出「${tabLabel}」`,
      appName: tabMeta?.appName || '权限调整',
    });
    showToast(`已停止查看「${tabLabel}」`);
  }

  function toggleRule(ruleId) {
    const nextRules = st.rules.map((r) => (r.id === ruleId ? { ...r, enabled: !r.enabled } : r));
    const toggled = nextRules.find((r) => r.id === ruleId);
    if (Object.keys(st.connected).length > 0) {
      runEvaluation(scenarioId, st.connected, {
        sourceLabel: `调整条件：${toggled.short}`,
        appName: '提醒规则',
        rulesOverride: nextRules,
      });
      showToast(`${toggled.enabled ? '已开启' : '已关闭'}「${toggled.short}」，已重新核对`);
    } else {
      patchWorld(scenarioId, { rules: nextRules });
    }
  }

  function applyRevisions(updates) {
    const ids = Object.keys(updates);
    if (ids.length === 0) return;
    const syncedSiblingNow = Boolean(siblingDocId && ids.includes(siblingDocId));
    patchWorld(scenarioId, (cur) => {
      const prevDocs = JSON.parse(JSON.stringify(cur.docs));
      const nextDocs = { ...cur.docs };
      for (const id of ids) {
        if (nextDocs[id]) nextDocs[id] = { ...nextDocs[id], text: updates[id] };
      }
      const logEntry = {
        id: `apply-${Date.now()}`,
        time: nowLabel(),
        source: '确认更新',
        interrupted: false,
        tag: '已更新',
        outcome: `已按你的确认更新 ${ids.length} 处内容${syncedSiblingNow ? `（含同项目关联任务「${scenario.tasks[1].name}」）` : ''}。`,
      };
      const autoNoteObj = {
        id: `auto-apply-${Date.now()}`,
        time: nowLabel(),
        source: '正式文档与关联任务',
        appName: '已确认同步',
        title: `已更新 ${ids.length} 处内容${syncedSiblingNow ? `，同项目「${scenario.tasks[1].name}」已自动联动` : ''}`,
        action: '已确认更新',
        kind: 'quiet',
      };
      return {
        ...cur,
        agentPhase: 'working',
        docs: nextDocs,
        siblingSynced: cur.siblingSynced || syncedSiblingNow,
        appliedHistory: [{ prevDocs, prevSiblingSynced: cur.siblingSynced, ids }, ...cur.appliedHistory],
        pendingCue: false,
        hasQuietUpdate: true,
        snoozed: false,
        autoNotes: [autoNoteObj, ...cur.autoNotes].slice(0, 12),
        logs: [logEntry, ...cur.logs].slice(0, 20),
      };
    });
    setDrawer('');
    showToast(
      syncedSiblingNow
        ? `已更新 ${ids.length} 处内容，同项目「${scenario.tasks[1].name}」也已同步`
        : `已更新 ${ids.length} 处正式文档，随时可撤销`,
    );
  }

  function syncSiblingDirectly() {
    if (!siblingDocId || !st.evaluation?.impacts) return;
    const siblingImpact = st.evaluation.impacts.find((x) => x.id === siblingDocId);
    if (!siblingImpact) return;
    applyRevisions({ [siblingDocId]: siblingImpact.proposedText });
  }

  function undoLastRevision() {
    if (st.appliedHistory.length === 0) return;
    patchWorld(scenarioId, (cur) => {
      const [latest, ...rest] = cur.appliedHistory;
      const logEntry = {
        id: `undo-${Date.now()}`,
        time: nowLabel(),
        source: '撤销修改',
        interrupted: false,
        tag: '已恢复',
        outcome: '已撤销上一轮修改，恢复原稿。',
      };
      return {
        ...cur,
        docs: latest.prevDocs,
        siblingSynced: Boolean(latest.prevSiblingSynced),
        appliedHistory: rest,
        logs: [logEntry, ...cur.logs].slice(0, 20),
      };
    });
    showToast('已撤销修改，恢复原稿');
  }

  function resetScenario() {
    stopAutoDemo();
    setDrawer('');
    setWhisper('');
    setSwipeOffset(0);
    setComposerText('');
    setChatExtras((prev) => ({ ...prev, [scenarioId]: [] }));
    patchWorld(scenarioId, createScenarioState(scenarioId));
    showToast('已重置到初始状态');
  }

  // Calm, readable 6-step guided autoplay (~28s total) with plain annotations
  const DEMO_SCRIPT = [
    {
      step: 0,
      phase: '01 日常工作',
      note: '平时保持清爽对话流，小球随天气/季节待机陪伴。接下来左滑结论卡片让 Kimi 开始帮你盯着。',
      focus: 'conclusion',
      duration: 4200,
    },
    {
      step: 1,
      phase: '02 设置跟进',
      note: '消息亮起蓝光、实体小球浮现，用直白选项定好“能看哪些资料、什么算重要、什么时候提醒我”。',
      focus: 'config',
      duration: 5000,
    },
    {
      step: 2,
      phase: '02 → 03 连接外部资料',
      note: '把小球拖到右侧外部应用，只授权那一页或文件夹；左侧「实时资料备忘」随之自动同步。',
      focus: 'external',
      duration: 4600,
    },
    {
      step: 3,
      phase: '03 后台自动整理',
      note: '切去紫色关联任务后，外部新增常规内容——画布轻闪绿光、自动记进备忘，完全不打扰你。',
      focus: 'sidebar',
      duration: 5200,
    },
    {
      step: 4,
      phase: '04 发现关键变化',
      note: '出现动摇结论的新证据——外部画布与侧栏同步变红，小球切星星眼提醒，并顺带标出受影响的紫色关联任务。',
      focus: 'urgent',
      duration: 5200,
    },
    {
      step: 5,
      phase: '05 窗内对照与联动更新',
      note: '核对抽屉在 Kimi 窗内展开、右窗全程可见；可勾选正式文档与同项目关联任务一并更新（演示完成）。',
      focus: 'drawer',
      duration: 4500,
    },
  ];

  function applyDemoStep(stepIdx, targetId) {
    const sc = SCENARIOS[targetId];
    const firstTab = sc.tabs[0].id;
    clearTimeout(toastTimer.current);
    setToast('');
    if (stepIdx === 0) {
      setDrawer('');
      setWhisper('');
      setSwipeOffset(0);
      patchWorld(targetId, createScenarioState(targetId));
    } else if (stepIdx === 1) {
      setDrawer('');
      activateAgent(targetId);
    } else if (stepIdx === 2) {
      setDrawer('');
      readTab(firstTab, sc.initialExternal[firstTab], false, targetId, true);
    } else if (stepIdx === 3) {
      setDrawer('');
      patchWorld(targetId, (cur) => ({
        ...cur,
        agentPhase: 'working',
        activeTask: 1,
        connected: {
          ...cur.connected,
          [firstTab]: {
            snapshot: JSON.parse(JSON.stringify(cur.external[firstTab])),
            live: true,
            lastChecked: nowLabel(),
          },
        },
      }));
      setTimeout(() => {
        simulateNoise(firstTab, targetId);
      }, 650);
    } else if (stepIdx === 4) {
      setDrawer('');
      simulateImpact(firstTab, targetId);
    } else if (stepIdx === 5) {
      setDrawer('review');
    }
  }

  useEffect(() => {
    clearTimeout(demoTimer.current);
    if (!autoDemo || autoDemo.paused) return;
    const curBeat = DEMO_SCRIPT[autoDemo.step];
    if (!curBeat) return;
    if (autoDemo.step >= DEMO_SCRIPT.length - 1) {
      demoTimer.current = setTimeout(() => {
        setAutoDemo((prev) => (prev ? { ...prev, paused: true } : null));
      }, curBeat.duration);
      return;
    }
    demoTimer.current = setTimeout(() => {
      const nextStep = autoDemo.step + 1;
      applyDemoStep(nextStep, autoDemo.targetId);
      setAutoDemo((prev) => (prev ? { ...prev, step: nextStep } : null));
    }, curBeat.duration);
    return () => clearTimeout(demoTimer.current);
  }, [autoDemo?.step, autoDemo?.paused, autoDemo?.targetId]);

  function runAutoDemo() {
    if (autoDemo) {
      setAutoDemo((prev) => (prev ? { ...prev, paused: !prev.paused } : null));
      return;
    }
    const targetId = scenarioId;
    applyDemoStep(0, targetId);
    setAutoDemo({ step: 0, paused: false, targetId });
  }

  function stepAutoDemo(delta) {
    if (!autoDemo) return;
    const nextStep = Math.max(0, Math.min(DEMO_SCRIPT.length - 1, autoDemo.step + delta));
    if (nextStep === autoDemo.step) return;
    if (nextStep < autoDemo.step) {
      applyDemoStep(0, autoDemo.targetId);
      for (let i = 1; i <= nextStep; i++) applyDemoStep(i, autoDemo.targetId);
    } else {
      applyDemoStep(nextStep, autoDemo.targetId);
    }
    setAutoDemo((prev) => (prev ? { ...prev, step: nextStep } : null));
  }

  function toggleDetachedWindow() {
    if (popup) {
      if (popRef.current && !popRef.current.closed) popRef.current.close();
      popRef.current = null;
      setPopup(null);
      return;
    }
    const child = openDetachedWindow(`${scenario.label} · 外部应用`);
    if (!child) {
      showToast('浏览器未打开新窗口，可直接在当前双窗拖放');
      return;
    }
    popRef.current = child.w;
    child.w.addEventListener('pagehide', () => {
      if (popRef.current === child.w) {
        popRef.current = null;
        setPopup(null);
        setDragging(false);
        setHot(false);
      }
    });
    setPopup(child);
  }

  function hoverTabFromEvent(e) {
    const hit = e.currentTarget.ownerDocument.elementFromPoint(e.clientX, e.clientY);
    const tab = hit?.closest('[data-source]')?.dataset.source;
    if (tab && tab !== st.activeTab) patchWorld(scenarioId, { activeTab: tab });
    return tab || st.activeTab;
  }

  function handleDropLand(e) {
    const which = hoverTabFromEvent(e);
    landingRef.current = { x: e.clientX, y: e.clientY };
    readTab(which);
  }

  const dropProps = {
    onDragEnter: (e) => {
      if (!dragging && !Array.from(e.dataTransfer.types).includes(DRAG_MIME)) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
      setHot(true);
      hoverTabFromEvent(e);
    },
    onDragOver: (e) => {
      if (!dragging && !Array.from(e.dataTransfer.types).includes(DRAG_MIME)) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
      setHot(true);
      hoverTabFromEvent(e);
    },
    onDragLeave: (e) => {
      if (!e.currentTarget.contains(e.relatedTarget)) setHot(false);
    },
    onDrop: (e) => {
      e.preventDefault();
      if (
        e.dataTransfer.getData(DRAG_MIME) === 'kimi-task' ||
        (dragging && e.dataTransfer.getData('text/plain') === 'Kimi Work Task Orb')
      ) {
        handleDropLand(e);
      } else {
        setHot(false);
        setDragging(false);
      }
    },
  };

  const connectedKeys = Object.keys(st.connected);
  const anyLive = connectedKeys.some((k) => st.connected[k]?.live);
  const isUrgent = Boolean(st.pendingCue && st.evaluation?.status === 'impact');
  const isAgentWorking = Boolean(
    workingTab || anyLive || st.agentPhase === 'working' || st.agentPhase === 'intervening',
  );
  const hasApplied = st.appliedHistory.length > 0;
  const primaryTheme = themeStyle(primaryColorObj);
  const currentTheme = themeStyle(currentColorObj);
  const currentTaskObj = scenario.tasks[st.activeTask];
  const connectedTab = st.connected[st.activeTab];
  const isStale = Boolean(
    connectedTab && JSON.stringify(connectedTab.snapshot) !== JSON.stringify(st.external[st.activeTab]),
  );
  const metrics = st.evaluation?.metrics || scenario.metricsBaseline;
  const quietLogCount = st.logs.filter((l) => l.tag.includes('归档') || l.tag.includes('记下')).length;

  const primaryTextStatus = isUrgent ? 'urgent' : st.hasQuietUpdate ? 'updated' : 'normal';
  const siblingTextStatus = st.siblingSynced ? 'updated' : isUrgent ? 'ripple' : 'normal';

  // Everyday product-facing status label in Kimi header (not designer stage IDs)
  const phaseBadge =
    drawer === 'review'
      ? '核对与更新'
      : isUrgent
        ? '发现关键变化'
        : st.agentPhase === 'working' || anyLive
          ? '后台帮看中'
          : st.agentPhase === 'configuring'
            ? '设置跟进'
            : '日常讨论';

  const isCardHighlighted = st.agentPhase === 'configuring' || isUrgent;
  const demoFocus = autoDemo ? DEMO_SCRIPT[autoDemo.step]?.focus : '';

  const extEdgeState = !connectedTab
    ? 'none'
    : isUrgent
      ? 'urgent'
      : workingTab === st.activeTab
        ? 'working'
        : st.hasQuietUpdate
          ? 'updated'
          : connectedTab.live
            ? 'working'
            : 'linked';

  const formalDocs = Object.values(st.docs).filter((d) => d.kind !== 'sibling_task');
  const siblingDoc = siblingDocId ? st.docs[siblingDocId] : null;
  const siblingHasRipple = Boolean(
    st.evaluation?.status === 'impact' && !st.siblingSynced && st.evaluation.impacts.some((i) => i.id === siblingDocId),
  );

  // Two-way bridge with Showcase Hero interactive 1-2-3-4 stepper
  const heroJumpRef = useRef(null);
  heroJumpRef.current = (step) => {
    const targetId = scenarioId;
    const sc = SCENARIOS[targetId];
    const firstTab = sc.tabs[0].id;
    stopAutoDemo();
    clearTimeout(toastTimer.current);
    setToast('');
    if (step === 1) {
      setDrawer('');
      setWhisper('');
      patchWorld(targetId, {
        ...createScenarioState(targetId),
        activeTask: 0,
        agentPhase: 'configuring',
      });
    } else if (step === 2) {
      setDrawer('');
      setWhisper('');
      const fresh = createScenarioState(targetId);
      patchWorld(targetId, {
        ...fresh,
        activeTask: 0,
        activeTab: firstTab,
        agentPhase: 'working',
      });
      readTab(firstTab, fresh.external[firstTab], false, targetId, true);
    } else if (step === 3) {
      setDrawer('');
      const fresh = createScenarioState(targetId);
      patchWorld(targetId, {
        ...fresh,
        agentPhase: 'working',
        activeTask: 1,
        activeTab: firstTab,
        connected: {
          [firstTab]: {
            snapshot: JSON.parse(JSON.stringify(fresh.external[firstTab])),
            live: true,
            lastChecked: nowLabel(),
          },
        },
      });
      setTimeout(() => simulateNoise(firstTab, targetId), 200);
      setTimeout(() => simulateImpact(firstTab, targetId), 1150);
    } else if (step === 4) {
      const curWorld = worldsRef.current[targetId];
      if (curWorld.evaluation?.status !== 'impact') {
        const fresh = createScenarioState(targetId);
        patchWorld(targetId, {
          ...fresh,
          agentPhase: 'working',
          activeTab: firstTab,
          connected: {
            [firstTab]: {
              snapshot: JSON.parse(JSON.stringify(fresh.external[firstTab])),
              live: true,
              lastChecked: nowLabel(),
            },
          },
        });
        setTimeout(() => {
          simulateImpact(firstTab, targetId);
          setTimeout(() => setDrawer('review'), 560);
        }, 80);
      } else {
        setDrawer('review');
      }
    }
  };

  // Smoothly scroll the setup card into view when activated (especially helpful in compact/embedded heights)
  useEffect(() => {
    if (st.agentPhase !== 'configuring') return;
    const t = window.setTimeout(() => {
      document.querySelector('[data-config-panel]')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 60);
    return () => clearTimeout(t);
  }, [st.agentPhase, scenarioId]);

  useEffect(() => {
    if (!isEmbedded) return;
    const onMessage = (e) => {
      if (e.data?.type === 'kimi-hero-step' && typeof e.data.step === 'number') {
        heroJumpRef.current?.(e.data.step);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [isEmbedded]);

  useEffect(() => {
    if (!isEmbedded || !window.parent) return;
    const step1Done = st.agentPhase !== 'idle';
    const step2Done = connectedKeys.length > 0;
    const step3Done = Boolean(st.hasQuietUpdate || st.evaluation?.status === 'impact');
    const step4Done = Boolean(drawer === 'review' || hasApplied);
    const activeStep = step4Done
      ? 4
      : isUrgent || step3Done
        ? 3
        : step2Done
          ? 2
          : step1Done
            ? 1
            : 0;
    window.parent.postMessage(
      {
        type: 'kimi-state-sync',
        activeStep,
        done: { 1: step1Done, 2: step2Done, 3: step3Done, 4: step4Done },
      },
      '*',
    );
  }, [isEmbedded, st.agentPhase, connectedKeys.length, st.hasQuietUpdate, st.evaluation?.status, isUrgent, drawer, hasApplied]);

  const externalView = (
    <ExternalWindow
      style={primaryTheme}
      orbColor={primaryColorObj.key}
      orbTheme={orbTheme}
      scenario={scenario}
      activeTab={st.activeTab}
      onSelectTab={(tabId) => patchWorld(scenarioId, { activeTab: tabId })}
      external={st.external}
      onUpdateExternal={(tabId, nextData) => updateExternal(tabId, nextData)}
      onSimNoise={(tabId) => simulateNoise(tabId)}
      onSimImpact={(tabId) => simulateImpact(tabId)}
      connectedTab={connectedTab}
      edgeState={extEdgeState}
      evaluationHeadline={st.evaluation?.headline || ''}
      stale={isStale}
      working={workingTab === st.activeTab}
      dragging={dragging}
      hot={hot}
      dropProps={dropProps}
      onReadOnce={(tabId) => readTab(tabId)}
      onToggleLive={(tabId) => toggleLive(tabId)}
      onRemoveSource={(tabId) => removeSource(tabId)}
      onOpenReview={() => setDrawer('review')}
      onOpenBoundaries={() => setDrawer('boundaries')}
      detached={Boolean(popup)}
      onToggleWindow={toggleDetachedWindow}
      landingRef={landingRef}
    />
  );

  return (
    <div
      className={`app-shell ${isEmbedded ? 'is-embedded' : ''} ${demoFocus ? `demo-focus-${demoFocus}` : ''}`.trim()}
      style={currentTheme}
      onPointerDownCapture={(e) => {
        if (autoDemo && !e.target.closest('[data-autoplay]') && !e.target.closest('[data-demo-bar]')) {
          stopAutoDemo();
        }
      }}
    >
      {/* Minimal Floating Top Strip (no heavy chrome bar) */}
      <header className={`global-bar floating ${isEmbedded ? 'is-embedded' : ''}`}>
        <div className="global-left">
          <div className="brand-lockup">
            <img src={logo} alt="Kimi" />
            <b>Kimi Work</b>
          </div>
          <div className="scenario-switch" role="tablist" aria-label="切换场景">
            <button
              type="button"
              role="tab"
              data-scenario="investing"
              aria-selected={scenarioId === 'investing'}
              onClick={() => switchScenario('investing')}
            >
              <TrendingUp size={14} />
              <span>投资研究</span>
            </button>
            <button
              type="button"
              role="tab"
              data-scenario="research"
              aria-selected={scenarioId === 'research'}
              onClick={() => switchScenario('research')}
            >
              <FlaskConical size={14} />
              <span>科研探索</span>
            </button>
          </div>
        </div>

        <div className="global-right">
          {showShowcaseLink && (
            <a href="./showcase.html" className="top-btn ghost-link">
              <ArrowLeft size={13} />
              <span>设计展示</span>
            </a>
          )}
          <button
            type="button"
            data-autoplay
            className={`top-btn ${autoDemo ? 'playing' : 'primary-soft'}`}
            onClick={runAutoDemo}
          >
            {autoPlaying ? <Pause size={14} /> : <Play size={14} />}
            <span>{autoPlaying ? '暂停演示' : autoDemo ? '继续演示' : '自动演一遍'}</span>
          </button>
          <button type="button" className="icon" title="重置" aria-label="重置" onClick={resetScenario}>
            <RotateCcw size={15} />
          </button>
          <button type="button" className="icon" title="使用说明" aria-label="使用说明" onClick={() => setDrawer('help')}>
            <Info size={16} />
          </button>
        </div>
      </header>

      {/* Main Dual-Window Canvas */}
      <main className={`desk-stage ${popup ? 'popped' : ''}`}>
        {/* LEFT WINDOW: Kimi Work */}
        <section className="kimi-window" aria-label="Kimi Work 主工作台">
          {railOpen && (
            <aside className="kimi-rail">
              <div className="rail-top">
                <WindowLights />
                <button
                  type="button"
                  className="icon"
                  aria-label="收起侧栏"
                  onClick={() => setRailOpen(false)}
                >
                  <PanelLeft size={15} />
                </button>
              </div>
              <div className="mode-pill">
                <button type="button" className="active">
                  <Monitor size={13} /> Work
                </button>
                <button type="button" onClick={() => showToast('本原型演示 Work 模式下的持续帮看与自动整理')}>
                  <MessageCircleMore size={13} /> Chat
                </button>
              </div>

              <div className="rail-sec">项目文档</div>
              <button type="button" className="rail-row project" onClick={() => setDrawer('docs')}>
                <Folder size={14} />
                <span>{scenario.project}</span>
              </button>
              {formalDocs.map((doc) => {
                const updated = doc.text !== scenario.initialDocs[doc.id].text;
                return (
                  <button
                    key={doc.id}
                    type="button"
                    data-open-docs
                    className="rail-row doc"
                    onClick={() => setDrawer('docs')}
                  >
                    <FileText size={13} />
                    <span>{doc.docTitle.split('·')[0].trim()}</span>
                    {updated && <Check size={12} className="doc-ok" />}
                  </button>
                );
              })}

              {/* Auto-growing live knowledge memo right inside Project Docs */}
              <button
                type="button"
                data-open-auto-notes
                className={`rail-row doc auto-memo ${st.autoNotes.length > 1 ? 'has-live' : ''} ${memoFlash ? 'just-updated' : ''}`}
                title="每接入或检测到新资料，Kimi 自动整理到这里"
                onClick={() => setDrawer('docs')}
              >
                <Sparkles size={13} />
                <span>实时资料备忘</span>
                <em className="auto-count-pill" data-auto-notes-count>
                  自动·{st.autoNotes.length}
                </em>
              </button>

              <div className="rail-sec">同项目任务</div>
              {scenario.tasks.map((task) => {
                const isSelected = st.activeTask === task.id;
                const isPrimary = task.id === 0;
                const rowColor = COLORS[palette[task.id]];
                const statusVal = isPrimary ? primaryTextStatus : siblingTextStatus;
                const blinkingDot = isPrimary && isAgentWorking;

                return (
                  <button
                    key={task.id}
                    type="button"
                    data-task-id={task.id}
                    data-task-status={statusVal}
                    style={themeStyle(rowColor)}
                    className={`rail-row task status-${statusVal} ${isSelected ? 'selected' : ''}`}
                    aria-current={isSelected ? 'page' : undefined}
                    onClick={() => patchWorld(scenarioId, { activeTask: task.id })}
                  >
                    <span className={`task-dot ${blinkingDot ? 'dot-working' : ''}`} />
                    <span className="task-name-text">{task.name}</span>
                    {isPrimary && primaryTextStatus === 'urgent' && (
                      <em className="status-tag urgent" title="外部变化动摇核心假设，需你确认">
                        待确认
                      </em>
                    )}
                    {isPrimary && primaryTextStatus === 'updated' && (
                      <em className="status-tag updated" title="常规更新已自动记进实时备忘，未打扰你">
                        已记
                      </em>
                    )}
                    {!isPrimary && st.siblingSynced && (
                      <em className="status-tag updated" title="已随主任务联动更新">
                        已联动
                      </em>
                    )}
                    {!isPrimary && !st.siblingSynced && isUrgent && (
                      <em className="status-tag ripple" title="同项目主任务结论有变，建议同步此关联任务">
                        待联动
                      </em>
                    )}
                  </button>
                );
              })}
            </aside>
          )}

          <div className="kimi-main">
            <div className="kimi-header">
              {!railOpen && (
                <>
                  <WindowLights />
                  <button
                    type="button"
                    className="icon"
                    aria-label="展开侧栏"
                    onClick={() => setRailOpen(true)}
                  >
                    <PanelLeft size={16} />
                  </button>
                </>
              )}
              <span className="crumb-task">{currentTaskObj.name}</span>
              <TaskColorPicker
                taskIdx={st.activeTask}
                palette={palette}
                onPick={paintTask}
                orbTheme={orbTheme}
                onPickTheme={(t) => {
                  setOrbTheme(t);
                  const label = ORB_THEMES.find((x) => x.id === t)?.label || t;
                  showToast(`小球外观已切换为「${label}」`);
                }}
              />
              <span
                className={`phase-pill ${isUrgent ? 'urgent' : st.hasQuietUpdate ? 'updated' : ''}`}
                data-phase-pill
              >
                {phaseBadge}
              </span>
              <span className="flex" />
              <button
                type="button"
                data-open-boundaries
                className="head-chip"
                onClick={() => setDrawer('boundaries')}
              >
                <ShieldCheck size={13} />
                <span>权限</span>
              </button>
              <button
                type="button"
                data-open-log
                className="head-chip"
                style={primaryTheme}
                onClick={() => setDrawer('log')}
              >
                <History size={13} />
                <span>记录{quietLogCount > 0 ? ` · ${quietLogCount}` : ''}</span>
              </button>
            </div>

            <div className="kimi-scroll">
              {st.activeTask === 0 ? (
                <div className="thread-inner">
                  <div className="user-msg-wrap">
                    <div className="user-bubble">{scenario.userPrompt}</div>
                    <button type="button" className="file-chip" onClick={() => setDrawer('docs')}>
                      <FileSpreadsheet size={13} /> {scenario.contextChip}
                    </button>
                  </div>

                  <div className="kimi-reply">
                    <div className="reply-brand">
                      <img src={logo} alt="" />
                      <span>Kimi</span>
                    </div>

                    <h2>{scenario.introTitle}</h2>
                    <p className="reply-sub">{scenario.introSubtitle}</p>

                    <div
                      className={`message-card-wrap ${isCardHighlighted ? 'is-highlighted' : ''} ${isUrgent ? 'is-urgent' : ''} ${st.agentPhase === 'idle' ? 'can-peek' : ''}`}
                      data-conclusion-card
                    >
                      {st.agentPhase === 'idle' && (
                        <button
                          type="button"
                          className="hover-peek-orb"
                          aria-label="唤醒 Kimi 小球"
                          title="点我或左滑卡片，让 Kimi 帮你持续盯着"
                          onClick={() => activateAgent()}
                        >
                          <Orb size={38} state="peek" color={primaryColorObj.key} theme={orbTheme} />
                        </button>
                      )}
                      {isCardHighlighted && (
                        <div className="edge-orb-anchor">
                          <DraggableOrb
                            size={44}
                            state={isUrgent ? 'urgent' : 'peek'}
                            color={primaryColorObj.key}
                            theme={orbTheme}
                            dragging={dragging}
                            onDragState={setDragging}
                            onHot={setHot}
                            onHoverTab={hoverTabFromEvent}
                            onLand={handleDropLand}
                            onClickAction={() => {
                              if (isUrgent) setDrawer('review');
                              else readTab(st.activeTab);
                            }}
                            ariaLabel={isUrgent ? '点击核对重要变化' : '拖动实体小球到右侧应用'}
                            title={isUrgent ? '发现影响结论的变化，点击核对' : '拖到右侧外部应用即可让 Kimi 帮看那一页'}
                            className="edge-orb"
                          />
                        </div>
                      )}

                      <div
                        className={`swipe-shell ${swipeOffset > 20 ? 'swiping' : ''}`}
                        onPointerDown={(e) => {
                          if (st.agentPhase !== 'idle' || e.target.closest('button')) return;
                          swipeStartRef.current = e.clientX;
                          e.currentTarget.setPointerCapture(e.pointerId);
                        }}
                        onPointerMove={(e) => {
                          if (swipeStartRef.current === null) return;
                          const dx = Math.max(0, Math.min(96, swipeStartRef.current - e.clientX));
                          setSwipeOffset(dx);
                        }}
                        onPointerUp={() => {
                          if (swipeStartRef.current === null) return;
                          if (swipeOffset > 38) activateAgent();
                          else setSwipeOffset(0);
                          swipeStartRef.current = null;
                        }}
                        onPointerCancel={() => {
                          swipeStartRef.current = null;
                          setSwipeOffset(0);
                        }}
                        onWheel={(e) => {
                          if (st.agentPhase === 'idle' && e.deltaX > 24 && Math.abs(e.deltaY) < 14) {
                            activateAgent();
                          }
                        }}
                      >
                        {st.agentPhase === 'idle' && (
                          <div className="swipe-reveal">
                            <Orb size={24} state="peek" color={primaryColorObj.key} theme={orbTheme} trackCursor={false} />
                            <span>松开开始帮盯</span>
                          </div>
                        )}
                        <div
                          className={`conclusion-card ${isCardHighlighted ? 'glow-active' : ''} ${isUrgent ? 'urgent-card' : ''}`}
                          style={swipeOffset ? { transform: `translateX(-${swipeOffset}px)` } : undefined}
                        >
                          <div className="metrics-card">
                            {metrics.map((m) => (
                              <div key={m.id} className={`metric-row ${m.status}`}>
                                <span className="m-label">{m.label}</span>
                                <div className="m-bar">
                                  <span style={{ width: `${m.pct}%` }} />
                                </div>
                                <b className="m-val">{m.value}</b>
                              </div>
                            ))}
                          </div>

                          {st.agentPhase === 'idle' && (
                            <div className="idle-trigger-row">
                              <span className="swipe-hint">
                                <MoveLeft size={13} /> 左滑此卡片，让 Kimi 帮你持续盯着
                              </span>
                              <button
                                type="button"
                                data-activate-agent
                                className="btn-activate"
                                onClick={() => activateAgent()}
                              >
                                让 Kimi 帮盯 <ChevronRight size={13} />
                              </button>
                            </div>
                          )}

                          {isUrgent && st.evaluation && (
                            <div className="inline-urgent" data-proactive-cue>
                              <div className="urgent-meta">
                                <span className="urgent-dot" />
                                <b>{st.evaluation.headline}</b>
                              </div>
                              <div className="cue-actions">
                                <button
                                  type="button"
                                  data-open-review
                                  className="btn-primary"
                                  onClick={() => setDrawer('review')}
                                >
                                  核对依据与改稿 <ArrowRight size={14} />
                                </button>
                                <button
                                  type="button"
                                  className="btn-ghost"
                                  onClick={() =>
                                    patchWorld(scenarioId, {
                                      pendingCue: false,
                                      snoozed: true,
                                      agentPhase: 'working',
                                    })
                                  }
                                >
                                  稍后再看
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* STATE 02: Clean Stacked Tactile Setup Card (Zero Overflow) */}
                    {st.agentPhase === 'configuring' && (
                      <div className="config-panel" data-config-panel>
                        <div className="config-head">
                          <b>设置帮我跟进的方式</b>
                          <button
                            type="button"
                            className="btn-ghost"
                            onClick={() => patchWorld(scenarioId, { agentPhase: 'idle' })}
                          >
                            收起
                          </button>
                        </div>

                        {/* Section 1: Interactive Source Scope */}
                        <div className="cfg-block">
                          <div className="cfg-block-head">
                            <span className="cfg-k">能看哪些资料</span>
                            <span className="cfg-sub">点选或把左边小球拖到右侧</span>
                          </div>
                          <div className="cfg-source-grid">
                            <span className="cfg-chip fixed" title="始终参考本项目初稿">
                              <Check size={11} /> 底稿
                            </span>
                            {scenario.tabs.map((tab) => {
                              const isConn = Boolean(st.connected[tab.id]);
                              const TabIc =
                                tab.appType === 'browser'
                                  ? Globe
                                  : tab.appType === 'docs'
                                    ? FileText
                                    : tab.appType === 'obsidian'
                                      ? BookOpen
                                      : FolderOpen;
                              return (
                                <button
                                  key={tab.id}
                                  type="button"
                                  className={`cfg-source-pill ${isConn ? 'on' : ''}`}
                                  aria-pressed={isConn}
                                  onClick={() => {
                                    patchWorld(scenarioId, { activeTab: tab.id });
                                    if (isConn) removeSource(tab.id);
                                    else readTab(tab.id, undefined, false, scenarioId, true);
                                  }}
                                >
                                  <TabIc size={12} />
                                  <span>
                                    {tab.appName} {tab.label}
                                  </span>
                                  {isConn ? <Check size={11} /> : <Plus size={11} className="cfg-plus" />}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Section 2: 3-Column Visual Alert Policy Cards + Trigger Rules */}
                        <div className="cfg-block">
                          <div className="cfg-block-head">
                            <span className="cfg-k">什么时候提醒我</span>
                            <span className="cfg-sub">随时可在顶部「权限」里改</span>
                          </div>
                          <div className="cfg-alert-grid">
                            {ALERT_LEVELS.map((lv) => {
                              const active = st.alertLevel === lv.id;
                              return (
                                <button
                                  key={lv.id}
                                  type="button"
                                  className={`cfg-alert-card lv-${lv.id} ${active ? 'active' : ''}`}
                                  aria-pressed={active}
                                  onClick={() => patchWorld(scenarioId, { alertLevel: lv.id })}
                                >
                                  <div className="cfg-alert-top">
                                    <i className={`cfg-lv-dot lv-${lv.id}`} />
                                    <b>{lv.shortLabel}</b>
                                  </div>
                                  <small>{lv.shortHint}</small>
                                </button>
                              );
                            })}
                          </div>

                          {st.alertLevel !== 2 && (
                            <div className="cfg-rules-box">
                              <span className="cfg-rules-tag">判断标准</span>
                              <PersonalRulesBar rules={st.rules} onToggleRule={toggleRule} />
                            </div>
                          )}
                        </div>

                        {/* Section 3: Crisp 1-Line Auto-Memo & Write Boundary */}
                        <div className="cfg-boundary-strip">
                          <button
                            type="button"
                            role="switch"
                            aria-checked={st.autoUpdateNotes}
                            className="cfg-switch-btn"
                            onClick={() =>
                              patchWorld(scenarioId, (c) => ({ ...c, autoUpdateNotes: !c.autoUpdateNotes }))
                            }
                          >
                            <div className="cfg-boundary-copy">
                              <b>常规变化自动记进备忘</b>
                              <small>
                                <ShieldCheck size={11} /> 正式文档改前必问
                              </small>
                            </div>
                            <span className="switch" />
                          </button>
                        </div>

                        <div className="config-foot">
                          <span className="cfg-foot-meta">
                            {connectedKeys.length > 0
                              ? `已选 ${connectedKeys.length} 处外部资料`
                              : '可先开启，稍后再拖球补充资料'}
                          </span>
                          <button
                            type="button"
                            data-start-agent
                            className="btn-primary"
                            onClick={() => startAutonomousWork()}
                          >
                            开始帮我盯着 <ArrowRight size={14} />
                          </button>
                        </div>
                      </div>
                    )}

                    {/* STATE 03: Working / Quiet Updated Strip + Draggable Entity Orb */}
                    {(st.agentPhase === 'working' || (st.agentPhase === 'intervening' && !isUrgent)) && (
                      <>
                        <PersonalRulesBar rules={st.rules} onToggleRule={toggleRule} />

                        {connectedKeys.length > 0 && (
                          <div className="linked-strip">
                            {connectedKeys.map((key) => {
                              const tab = scenario.tabs.find((t) => t.id === key);
                              const info = st.connected[key];
                              return (
                                <span key={key} className="source-pill">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      patchWorld(scenarioId, { activeTab: key });
                                      popup?.w.focus();
                                    }}
                                  >
                                    <Link2 size={12} />
                                    {tab?.appName} · {tab?.label}
                                    <em>{info.live ? ' · 帮看中' : ' · 单次'}</em>
                                  </button>
                                  <button
                                    type="button"
                                    aria-label={`移除${tab?.label}`}
                                    onClick={() => removeSource(key)}
                                  >
                                    <X size={12} />
                                  </button>
                                </span>
                              );
                            })}
                          </div>
                        )}

                        {hasApplied && (
                          <div className="applied-banner" data-applied-banner>
                            <Orb size={28} state="updated" color={primaryColorObj.key} theme={orbTheme} trackCursor={false} />
                            <div className="banner-copy">
                              <b>
                                已按你的确认更新文档
                                {st.siblingSynced ? `（同项目「${scenario.tasks[1].name}」已联动）` : ''}
                              </b>
                              <small>外部原始资料未改动</small>
                            </div>
                            <button type="button" className="btn-soft-sm" data-undo-inline onClick={undoLastRevision}>
                              <Undo2 size={13} /> 撤销
                            </button>
                            <button type="button" className="btn-inline" onClick={() => setDrawer('docs')}>
                              看文档
                            </button>
                          </div>
                        )}

                        {!hasApplied && st.evaluation?.status === 'quiet' && (
                          <div className="quiet-card" data-quiet-card>
                            <Orb size={28} state="updated" color={primaryColorObj.key} theme={orbTheme} trackCursor={false} />
                            <div className="banner-copy">
                              <b>{st.evaluation.headline}</b>
                              <p>{st.evaluation.summary}</p>
                            </div>
                            <button type="button" className="btn-inline" onClick={() => setDrawer('docs')}>
                              看备忘
                            </button>
                          </div>
                        )}

                        {st.autoNotes.length > 1 && (
                          <button type="button" className="auto-notes-strip clickable" onClick={() => setDrawer('docs')}>
                            <Sparkles size={13} />
                            <span>
                              <b>已自动整理进「实时资料备忘」（{st.autoNotes.length} 条）：</b>
                              {st.autoNotes[0].title}
                            </span>
                            <ChevronRight size={13} />
                          </button>
                        )}

                        {st.snoozed && st.evaluation?.status === 'impact' && (
                          <button type="button" className="snoozed-pill" onClick={() => setDrawer('review')}>
                            <Orb size={20} state="urgent" color={primaryColorObj.key} theme={orbTheme} trackCursor={false} />
                            <span className="snoozed-text">待你确认：{st.evaluation.cueHeadline}</span>
                            <ChevronRight size={14} />
                          </button>
                        )}

                        <div className={`agent-dock ${dragging ? 'lifted' : ''}`}>
                          <DraggableOrb
                            size={48}
                            state={workingTab ? 'working' : anyLive ? 'working' : 'idle'}
                            color={primaryColorObj.key}
                            theme={orbTheme}
                            dragging={dragging}
                            onDragState={setDragging}
                            onHot={setHot}
                            onHoverTab={hoverTabFromEvent}
                            onLand={handleDropLand}
                            onClickAction={() => readTab(st.activeTab)}
                          />
                          <div className="dock-copy">
                            <b>
                              {dragging
                                ? '松开，把右侧当前页交给 Kimi'
                                : connectedKeys.length === 0
                                  ? '拖我到右侧应用，把更多资料交给 Kimi'
                                  : `正在帮看 ${connectedKeys.length} 个来源 · 可继续拖到右侧其他标签页`}
                            </b>
                            <small>
                              连接越多，左侧「实时资料备忘」越自动汇总；也可以切去「{scenario.tasks[1].name}」体验跨任务联动
                            </small>
                          </div>
                          <button
                            type="button"
                            className="btn-inline"
                            onClick={() => patchWorld(scenarioId, { activeTask: 1 })}
                          >
                            去关联任务 →
                          </button>
                        </div>
                      </>
                    )}

                    {/* Live interactive follow-up Q&A replies triggered from bottom Kimi composer */}
                    {(chatExtras[scenarioId] || []).map((turn) => (
                      <div key={turn.id} className="live-chat-turn">
                        <div className="user-msg-wrap compact">
                          <div className="user-bubble">{turn.q}</div>
                        </div>
                        <div className="live-kimi-answer">
                          <img src={logo} alt="" />
                          <p>{turn.a}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                /* PURPLE SIBLING TASK under the SAME PROJECT: live cross-task sync & ripple */
                <div className="thread-inner parallel-view">
                  <div className="user-msg-wrap">
                    <div className="user-bubble">{currentTaskObj.prompt}</div>
                  </div>
                  <div className="kimi-reply">
                    <div className="reply-brand">
                      <Orb size={24} color={currentColorObj.key} theme={orbTheme} trackCursor={false} />
                      <span>{currentTaskObj.name}</span>
                    </div>
                    <h2>{currentTaskObj.title}</h2>
                    <ul className="parallel-list">
                      {currentTaskObj.lines.map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                    <p className="reply-sub">{currentTaskObj.note}</p>

                    {/* Sibling Task ALREADY SYNCED with Primary Task */}
                    {st.siblingSynced && siblingDoc && (
                      <div className="sibling-sync-card" data-sibling-synced-card>
                        <div className="sibling-card-head">
                          <span>
                            <GitBranch size={13} /> 已随「{scenario.tasks[0].name}」联动更新
                          </span>
                          <button type="button" className="btn-soft-sm" onClick={undoLastRevision}>
                            <Undo2 size={12} /> 撤销
                          </button>
                        </div>
                        <p>{siblingDoc.text}</p>
                      </div>
                    )}

                    {/* Primary detected urgent change while user is in sibling task */}
                    {isUrgent && st.evaluation ? (
                      <div className="cross-card-wrap" style={primaryTheme} data-cross-task-cue>
                        <div className="edge-orb-anchor">
                          <button
                            type="button"
                            className="edge-orb"
                            aria-label="查看重要提醒"
                            onClick={() => setDrawer('review')}
                          >
                            <Orb size={44} state="urgent" color={primaryColorObj.key} theme={orbTheme} />
                          </button>
                        </div>
                        <div className="cross-task-cue">
                          <span className="cross-task-tag urgent">
                            <i /> 同项目「{scenario.tasks[0].name}」发现关键变化
                          </span>
                          <b>{st.evaluation.cueHeadline}</b>
                          <div className="cue-actions">
                            <button
                              type="button"
                              data-cross-open-review
                              className="btn-primary"
                              onClick={() => setDrawer('review')}
                            >
                              核对并决定是否联动更新 <ArrowRight size={14} />
                            </button>
                            <button
                              type="button"
                              className="btn-ghost"
                              onClick={() =>
                                patchWorld(scenarioId, {
                                  pendingCue: false,
                                  snoozed: true,
                                  agentPhase: 'working',
                                })
                              }
                            >
                              稍后再看
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : siblingHasRipple ? (
                      /* Primary applied formal docs without syncing purple task yet -> gentle 1-click sync prompt */
                      <div className="sibling-pending-card" data-sibling-pending-card>
                        <GitBranch size={15} />
                        <div className="banner-copy">
                          <b>同项目「{scenario.tasks[0].name}」已更新，当前任务尚未同步</b>
                          <p>你可以一键把最新结论同步到这里的对标与图表说明。</p>
                        </div>
                        <button type="button" className="btn-primary" onClick={syncSiblingDirectly}>
                          一键同步
                        </button>
                      </div>
                    ) : whisper ? (
                      <div className="quiet-whisper" data-quiet-whisper>
                        <BellOff size={14} />
                        <span className="whisper-text">{whisper}</span>
                        <button type="button" onClick={() => setDrawer('docs')}>
                          看备忘
                        </button>
                      </div>
                    ) : (
                      <div className="parallel-status" style={primaryTheme}>
                        <Orb
                          size={28}
                          state={anyLive ? 'working' : 'idle'}
                          color={primaryColorObj.key}
                          theme={orbTheme}
                          trackCursor={false}
                        />
                        <p className="parallel-copy">
                          {anyLive
                            ? `同项目「${scenario.tasks[0].name}」正在后台帮看外部资料；点右侧模拟新变化，观察绿字静默记备忘与跨任务联动提醒。`
                            : `当前处于同项目关联任务。可先回到「${scenario.tasks[0].name}」让 Kimi 开始帮看右侧资料。`}
                        </p>
                        <button
                          type="button"
                          className="btn-inline"
                          onClick={() => patchWorld(scenarioId, { activeTask: 0 })}
                        >
                          <ArrowLeft size={13} /> 返回
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Restrained Kimi Work Bottom Composer */}
            <form
              className="kimi-composer-wrap"
              onSubmit={(e) => {
                e.preventDefault();
                handleComposerSend();
              }}
            >
              <div className="kimi-composer">
                <input
                  type="text"
                  data-composer-input
                  value={composerText}
                  onChange={(e) => setComposerText(e.target.value)}
                  placeholder="继续问 Kimi，或拖上方小球去右侧外部应用…"
                  aria-label="给 Kimi 发送消息"
                />
                <button
                  type="button"
                  className="composer-quick-chip"
                  data-composer-quick
                  onClick={() => handleComposerSend('汇总一下目前所有已同步的外部线索')}
                >
                  汇总外部线索
                </button>
                <button
                  type="submit"
                  className="composer-send"
                  aria-label="发送"
                  disabled={!composerText.trim()}
                >
                  <ArrowUp size={14} />
                </button>
              </div>
            </form>
          </div>

          {drawer && (
            <ReviewDrawer
              style={primaryTheme}
              orbColor={primaryColorObj.key}
              orbTheme={orbTheme}
              mode={drawer}
              scenario={scenario}
              state={st}
              onClose={() => setDrawer('')}
              onApplyChanges={applyRevisions}
              onKeepOriginal={() => {
                patchWorld(scenarioId, { pendingCue: false, snoozed: false, agentPhase: 'working' });
                setDrawer('');
                showToast('已保留原稿');
              }}
              onUndo={undoLastRevision}
              onChangeAlertLevel={(lv) => {
                patchWorld(scenarioId, { alertLevel: lv });
                showToast(`提醒方式已调整为「${ALERT_LEVELS[lv].label}」`);
              }}
              onChangeUntil={(u) => patchWorld(scenarioId, { until: u })}
              onToggleDraft={() => patchWorld(scenarioId, (cur) => ({ ...cur, draftEnabled: !cur.draftEnabled }))}
              onToggleAutoNotes={() =>
                patchWorld(scenarioId, (cur) => ({ ...cur, autoUpdateNotes: !cur.autoUpdateNotes }))
              }
              onRemoveSource={removeSource}
              onToggleLearn={() =>
                patchWorld(scenarioId, (cur) => ({ ...cur, learnedPreference: !cur.learnedPreference }))
              }
            />
          )}
        </section>

        {/* RIGHT WINDOW: External Desktop Apps (Chrome / Google Docs / Finder / Obsidian) */}
        {popup ? (
          <div className="detached-placeholder">
            <Columns2 size={30} />
            <h3>外部应用已在独立窗口打开</h3>
            <p>把左侧小球直接拖进那个窗口，Kimi 就会只帮看那一页。</p>
            <button type="button" className="btn-soft" onClick={toggleDetachedWindow}>
              合并窗口
            </button>
            {createPortal(
              <div className="detached-shell" style={primaryTheme}>
                {externalView}
              </div>,
              popup.host,
            )}
          </div>
        ) : (
          externalView
        )}
      </main>

      {/* Calm Floating Auto-Demo Annotation Bar */}
      {autoDemo && (
        <div className="demo-caption-bar" data-demo-bar role="status" aria-live="polite">
          <div className="demo-cap-progress">
            <span
              key={`${autoDemo.step}-${autoDemo.paused}`}
              className={autoDemo.paused ? 'paused' : 'running'}
              style={{ animationDuration: `${DEMO_SCRIPT[autoDemo.step].duration}ms` }}
            />
          </div>
          <div className="demo-cap-inner">
            <span className="demo-cap-step">
              0{autoDemo.step + 1} / 0{DEMO_SCRIPT.length} · {DEMO_SCRIPT[autoDemo.step].phase}
            </span>
            <p className="demo-cap-note">{DEMO_SCRIPT[autoDemo.step].note}</p>
            <div className="demo-cap-ctrls">
              <button
                type="button"
                data-demo-pause
                className="demo-mini-btn"
                onClick={() => setAutoDemo((p) => (p ? { ...p, paused: !p.paused } : null))}
              >
                {autoDemo.paused ? <Play size={12} /> : <Pause size={12} />}
                <span>{autoDemo.paused ? '继续' : '暂停'}</span>
              </button>
              <button
                type="button"
                data-demo-next
                className="demo-mini-btn"
                disabled={autoDemo.step >= DEMO_SCRIPT.length - 1}
                onClick={() => stepAutoDemo(1)}
              >
                下一步 <ChevronRight size={12} />
              </button>
              <button
                type="button"
                className="icon demo-close-btn"
                aria-label="结束演示"
                title="结束演示"
                onClick={stopAutoDemo}
              >
                <X size={14} />
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && !autoDemo && !drawer && (
        <div className="toast-pill" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
