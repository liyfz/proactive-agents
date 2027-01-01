import React, { useState, useRef, useEffect, useLayoutEffect } from 'react';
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
  onHotTab,
  onLand,
  onClickAction,
  ariaLabel = '拖动蓝色小球到右侧窗口',
  title = '拖到右侧任意外部窗口即可让 Kimi 关注那一处，或点击直接连接',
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
    onHotTab(null);
  }

  function findTargetTab(e) {
    return document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-app-window]')?.dataset.appWindow || null;
  }

  function onPointerMove(e) {
    const start = touchRef.current;
    if (!start) return;
    if (!start.moved && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 6) return;
    start.moved = true;
    onDragState(true);
    setGhost({ left: e.clientX, top: e.clientY });
    onHotTab(findTargetTab(e));
  }

  function onPointerUp(e) {
    const start = touchRef.current;
    if (!start) return;
    if (start.moved) {
      lastDragRef.current = Date.now();
      const targetTab = findTargetTab(e);
      if (targetTab) onLand(e, targetTab);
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
  const [activeDocId, setActiveDocId] = useState(null);
  const [railOpen, setRailOpen] = useState(() => window.innerWidth >= 1100);
  const [dragging, setDragging] = useState(false);
  const [hotTab, setHotTab] = useState(null);
  const [workingTab, setWorkingTab] = useState(null);
  const [popup, setPopup] = useState(null);
  const [toast, setToast] = useState('');
  const [whisper, setWhisper] = useState('');
  const [autoDemo, setAutoDemo] = useState(null);
  const [swipeOffset, setSwipeOffset] = useState(0);
  const [composerText, setComposerText] = useState('');
  const [chatExtras, setChatExtras] = useState({ investing: [], research: [] });
  const [memoFlash, setMemoFlash] = useState(false);
  const [memoPulse, setMemoPulse] = useState(false);
  const [syncPulse, setSyncPulse] = useState(false);
  const [selfChecking, setSelfChecking] = useState(false);
  const [spotlightTab, setSpotlightTab] = useState(null);
  const [seamPos, setSeamPos] = useState({ x: 0, y: 300, visible: false });
  const [railGeom, setRailGeom] = useState({ top: 0, height: 48, orbTop: 15, bridgeTop: 0, bridgeHeight: 0 });

  const isEmbedded = typeof window !== 'undefined' && window.self !== window.top;
  const showDesignNotesLink = !isEmbedded && typeof window !== 'undefined' && window.location.protocol !== 'file:';

  const swipeStartRef = useRef(null);
  const landingRef = useRef(null);
  const popRef = useRef(null);
  const toastTimer = useRef(0);
  const whisperTimer = useRef(0);
  const demoTimer = useRef(0);
  const memoFlashTimer = useRef(0);
  const memoPulseTimer = useRef(0);
  const syncPulseTimer = useRef(0);
  const selfCheckTimer = useRef(0);
  const spotlightTimer = useRef(0);
  const deskStageRef = useRef(null);
  const kimiWinRef = useRef(null);
  const prevMemoCountRef = useRef(1);
  const railTrackRef = useRef(null);
  const railItemRefs = useRef({ brief: null, memo: null, task0: null, task1: null });
  const readTimers = useRef({});
  const worldsRef = useRef(worlds);
  worldsRef.current = worlds;

  const autoPlaying = Boolean(autoDemo && !autoDemo.paused);

  const scenario = SCENARIOS[scenarioId];
  const st = worlds[scenarioId];
  const primaryColorObj = COLORS[palette[0]];
  const currentColorObj = COLORS[palette[st.activeTask]];
  const siblingDocId = scenario.tasks[1]?.siblingDocId;

  // Trigger emerald shimmer + glide the roaming sidebar orb up to 「实时资料备忘」 when a quiet note lands
  useEffect(() => {
    const len = st.autoNotes.length;
    if (st.pendingCue) {
      setMemoPulse(false);
      clearTimeout(memoPulseTimer.current);
    }
    if (len > prevMemoCountRef.current) {
      setMemoFlash(true);
      clearTimeout(memoFlashTimer.current);
      memoFlashTimer.current = setTimeout(() => setMemoFlash(false), 950);

      if (!st.pendingCue) {
        setMemoPulse(true);
        clearTimeout(memoPulseTimer.current);
        memoPulseTimer.current = setTimeout(() => setMemoPulse(false), 2600);
      }
    }
    prevMemoCountRef.current = len;
  }, [st.autoNotes.length, st.pendingCue, scenarioId]);

  useEffect(() => {
    prevMemoCountRef.current = worldsRef.current[scenarioId].autoNotes.length;
    setMemoPulse(false);
    setSelfChecking(false);
  }, [scenarioId]);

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
      reply = `目前我已记住底稿里的核心假设，尚未连接右侧外部资料。你可以直接把右侧缝隙的悬浮小球拖进 ${scenario.tabs.map((t) => t.appName).join(' / ')}，我就会自动帮你盯着新动态。`;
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
        setHotTab(null);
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
    setHotTab(null);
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

  function applyRevisions(updates, annotations = null) {
    const ids = Object.keys(updates);
    if (ids.length === 0) return;
    const syncedSiblingNow = Boolean(siblingDocId && ids.includes(siblingDocId));
    patchWorld(scenarioId, (cur) => {
      const prevDocs = JSON.parse(JSON.stringify(cur.docs));
      const nextDocs = { ...cur.docs };
      for (const id of ids) {
        if (nextDocs[id]) nextDocs[id] = { ...nextDocs[id], text: updates[id] };
      }
      const nextNotes = annotations ? { ...(cur.docAnnotations || {}), ...annotations } : cur.docAnnotations || {};
      const logEntry = {
        id: `apply-${Date.now()}`,
        time: nowLabel(),
        source: '确认更新',
        interrupted: false,
        tag: '已对齐',
        outcome: `已按你的确认更新 ${ids.length} 处内容${syncedSiblingNow ? `（含同项目关联任务「${scenario.tasks[1].name}」）` : ''}。`,
      };
      const autoNoteObj = {
        id: `auto-apply-${Date.now()}`,
        time: nowLabel(),
        source: '正式文档与关联任务',
        appName: '已确认同步',
        title: `已更新 ${ids.length} 处内容${syncedSiblingNow ? `，同项目「${scenario.tasks[1].name}」已对齐` : ''}`,
        action: '已对齐',
        kind: 'quiet',
      };
      return {
        ...cur,
        agentPhase: 'working',
        docs: nextDocs,
        docAnnotations: nextNotes,
        siblingSynced: cur.siblingSynced || syncedSiblingNow,
        appliedHistory: [{ prevDocs, prevSiblingSynced: cur.siblingSynced, ids }, ...cur.appliedHistory],
        pendingCue: false,
        hasQuietUpdate: true,
        snoozed: false,
        autoNotes: [autoNoteObj, ...cur.autoNotes].slice(0, 12),
        logs: [logEntry, ...cur.logs].slice(0, 20),
      };
    });
    if (syncedSiblingNow) {
      setSyncPulse(true);
      clearTimeout(syncPulseTimer.current);
      syncPulseTimer.current = setTimeout(() => setSyncPulse(false), 2200);
    }
    setDrawer('');
    showToast(
      syncedSiblingNow
        ? `已更新 ${ids.length} 处内容，同项目「${scenario.tasks[1].name}」已对齐`
        : `已更新 ${ids.length} 处正式文档，随时可撤销`,
    );
  }

  function saveDocText(docId, nextText) {
    if (!nextText || !st.docs[docId]) return;
    patchWorld(scenarioId, (cur) => ({
      ...cur,
      docs: {
        ...cur.docs,
        [docId]: { ...cur.docs[docId], text: nextText },
      },
    }));
    showToast(`已保存对「${st.docs[docId].docTitle.split('·')[0].trim()}」的修改`);
  }

  function openDocDetail(docId) {
    setActiveDocId(docId);
    setDrawer('doc-detail');
  }

  function triggerSpotlight(tabId) {
    if (!tabId) return;
    if (st.activeTab !== tabId) {
      patchWorld(scenarioId, { activeTab: tabId });
    }
    setSpotlightTab(tabId);
    clearTimeout(spotlightTimer.current);
    spotlightTimer.current = setTimeout(() => setSpotlightTab(null), 2800);
    setTimeout(() => {
      document.querySelector('[data-spotlighted="true"]')?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }, 80);
  }

  function toggleFocusShield() {
    patchWorld(scenarioId, (cur) => {
      const next = !cur.focusShield;
      showToast(next ? '专注护盾已开启：深专注期间一切变化暂存至「今日留意」' : '专注护盾已关闭：恢复实时流光轻提醒');
      return { ...cur, focusShield: next };
    });
  }

  function syncSiblingDirectly() {
    if (!siblingDocId || !st.evaluation?.impacts) return;
    const siblingImpact = st.evaluation.impacts.find((x) => x.id === siblingDocId);
    if (!siblingImpact) return;
    applyRevisions({ [siblingDocId]: siblingImpact.proposedText });
  }

  function runSelfCheck() {
    if (selfChecking) return;
    setSelfChecking(true);
    clearTimeout(selfCheckTimer.current);
    const targetId = scenarioId;
    selfCheckTimer.current = setTimeout(() => {
      setSelfChecking(false);
      const sc = SCENARIOS[targetId];
      patchWorld(targetId, (cur) => {
        const sDocId = sc.tasks[1]?.siblingDocId;
        const hasDrift = Boolean(
          cur.evaluation?.status === 'impact' &&
            !cur.siblingSynced &&
            cur.appliedHistory.length > 0 &&
            cur.evaluation.impacts.some((i) => i.id === sDocId),
        );
        const urgentNow = Boolean(cur.pendingCue && cur.evaluation?.status === 'impact');
        const kind = hasDrift ? 'drift' : urgentNow ? 'urgent' : 'ok';
        const title = hasDrift
          ? '检测到跨任务口径不一致'
          : urgentNow
            ? '有 1 处影响结论的变化待拍板'
            : '口径一致 · 无需分心';
        const detail = hasDrift
          ? sc.selfCheckDrift
          : urgentNow
            ? cur.evaluation.decisionPrompt || cur.evaluation.cueHeadline
            : sc.selfCheckQuiet;
        const t = nowLabel();
        const logEntry = {
          id: `selfcheck-${Date.now()}`,
          time: t,
          source: '主动口径自检',
          interrupted: hasDrift || urgentNow,
          tag: hasDrift ? '待对齐' : urgentNow ? '待拍板' : '口径一致',
          outcome: detail,
        };
        const autoNoteObj = {
          id: `auto-sc-${Date.now()}`,
          time: t,
          source: sc.deadline,
          appName: '主动自检',
          title: `${title}：${detail}`,
          action: hasDrift ? '建议对齐' : '已自动复核',
          kind: hasDrift || urgentNow ? 'urgent' : 'quiet',
        };
        return {
          ...cur,
          hasQuietUpdate: kind === 'ok' ? true : cur.hasQuietUpdate,
          selfCheckResult: { kind, title, detail, time: t },
          autoNotes: [autoNoteObj, ...cur.autoNotes].slice(0, 12),
          logs: [logEntry, ...cur.logs].slice(0, 20),
        };
      });
    }, 420);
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
    setMemoPulse(false);
    setSyncPulse(false);
    setSelfChecking(false);
    setSpotlightTab(null);
    clearTimeout(memoPulseTimer.current);
    clearTimeout(syncPulseTimer.current);
    clearTimeout(selfCheckTimer.current);
    clearTimeout(spotlightTimer.current);
    setChatExtras((prev) => ({ ...prev, [scenarioId]: [] }));
    patchWorld(scenarioId, createScenarioState(scenarioId));
    showToast('已重置到初始状态');
  }

  // Calm, readable 6-step guided autoplay (~28s total) with plain annotations
  const DEMO_SCRIPT = [
    {
      step: 0,
      phase: '01 日常工作',
      note: '小球自由悬浮在左右窗口缝隙，随时可直接拖往右侧三扇独立窗口，也可点左侧卡片调整习惯。',
      focus: 'conclusion',
      duration: 4200,
    },
    {
      step: 1,
      phase: '02 沿用个人习惯',
      note: 'Kimi 沿用你的个人判断习惯预填好关注边界，无需手写复杂规则。',
      focus: 'config',
      duration: 5000,
    },
    {
      step: 2,
      phase: '02 → 03 拖球单窗授权',
      note: '把中间悬浮球拖进右侧 Chrome，仅授权那一扇窗进入柔和青绿「关注中」，下方两窗保持完全隔离。',
      focus: 'external',
      duration: 4600,
    },
    {
      step: 3,
      phase: '03 绿光关注 · 静默消化',
      note: '切去关联任务后收到常规公告：侧栏小球携绿光滑上「实时资料备忘」静默归档，绝不打扰。',
      focus: 'sidebar',
      duration: 5200,
    },
    {
      step: 4,
      phase: '04 流光玻璃轻提醒',
      note: '动摇核心结论时，外窗与悬浮球呈现柔和暖琥珀流光玻璃，侧栏拉起跨任务连线，零报错焦虑。',
      focus: 'urgent',
      duration: 5200,
    },
    {
      step: 5,
      phase: '05 窗内 10 秒溯源拍板',
      note: '核对抽屉留在 Kimi 窗内，每张卡片直给前后改动，支持行内批注、点击「溯源」高亮右侧原文并一键齐步。',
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
        setHotTab(null);
      }
    });
    setPopup(child);
  }

  function handleDropLand(e, targetTabId) {
    const which = targetTabId || st.activeTab;
    landingRef.current = { x: e.clientX, y: e.clientY };
    readTab(which, undefined, false, scenarioId, true);
  }

  function makeDropProps(tabId) {
    return {
      onDragEnter: (e) => {
        if (!dragging && !Array.from(e.dataTransfer.types).includes(DRAG_MIME)) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
        setHotTab(tabId);
      },
      onDragOver: (e) => {
        if (!dragging && !Array.from(e.dataTransfer.types).includes(DRAG_MIME)) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
        setHotTab(tabId);
      },
      onDragLeave: (e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          setHotTab((prev) => (prev === tabId ? null : prev));
        }
      },
      onDrop: (e) => {
        e.preventDefault();
        if (
          e.dataTransfer.getData(DRAG_MIME) === 'kimi-task' ||
          (dragging && e.dataTransfer.getData('text/plain') === 'Kimi Work Task Orb')
        ) {
          handleDropLand(e, tabId);
        } else {
          setHotTab(null);
          setDragging(false);
        }
      },
    };
  }

  const connectedKeys = Object.keys(st.connected);
  const anyLive = connectedKeys.some((k) => st.connected[k]?.live);
  const isUrgent = Boolean(st.pendingCue && st.evaluation?.status === 'impact');
  const isBuffered = Boolean(isUrgent && st.focusShield);
  const showActiveDecision = Boolean(isUrgent && !st.focusShield);
  const isAgentWorking = Boolean(
    workingTab || anyLive || st.agentPhase === 'working' || st.agentPhase === 'intervening',
  );
  const hasApplied = st.appliedHistory.length > 0;
  const primaryTheme = themeStyle(primaryColorObj);
  const currentTheme = themeStyle(currentColorObj);
  const currentTaskObj = scenario.tasks[st.activeTask];
  const metrics = st.evaluation?.metrics || scenario.metricsBaseline;
  const quietLogCount = st.logs.filter((l) => l.tag.includes('归档') || l.tag.includes('记下')).length;

  // Clean 2-Color Status Grammar: watching (serene green) | urgent (restraint red) | normal (calm neutral)
  const primaryTextStatus = isUrgent ? 'urgent' : anyLive ? 'watching' : 'normal';
  const siblingTextStatus = isUrgent ? 'linked-urgent' : st.siblingSynced && hasApplied ? 'synced' : 'normal';

  const phaseBadge =
    drawer === 'review'
      ? '核对与拍板'
      : showActiveDecision
        ? '待你拍板'
        : isBuffered
          ? '专注暂存 1'
          : anyLive
            ? `关注 ${connectedKeys.length} 处`
            : st.agentPhase === 'configuring'
              ? '确认关注方式'
              : '日常讨论';

  const isCardHighlighted = st.agentPhase === 'configuring' || showActiveDecision;
  const demoFocus = autoDemo ? DEMO_SCRIPT[autoDemo.step]?.focus : '';

  function getTabEdgeState(tabId) {
    const conn = st.connected[tabId];
    if (!conn) return 'none';
    if (workingTab === tabId) return 'scanning';
    if (
      isUrgent &&
      (!st.evaluation?.impactTabIds?.length || st.evaluation.impactTabIds.includes(tabId))
    ) {
      return 'urgent';
    }
    return conn.live ? 'watching' : 'paused';
  }

  function isTabStale(tabId) {
    const conn = st.connected[tabId];
    return Boolean(conn && JSON.stringify(conn.snapshot) !== JSON.stringify(st.external[tabId]));
  }

  const formalDocs = Object.values(st.docs).filter((d) => d.kind !== 'sibling_task');
  const siblingDoc = siblingDocId ? st.docs[siblingDocId] : null;
  const siblingHasRipple = Boolean(
    st.evaluation?.status === 'impact' && !st.siblingSynced && st.evaluation.impacts.some((i) => i.id === siblingDocId),
  );

  // Roaming Personal Agent spotlight & mini Orb state inside the clean left sidebar
  const quietSavedCount = st.autoNotes.filter((n) => n.kind === 'quiet').length;
  const showContextBridge = Boolean(isUrgent || siblingHasRipple || syncPulse);
  const railFocusTarget =
    drawer === 'brief'
      ? 'brief'
      : drawer === 'memo'
        ? 'memo'
        : isUrgent
          ? 'task0'
          : memoPulse
            ? 'memo'
            : syncPulse || siblingHasRipple
              ? 'task1'
              : anyLive || st.agentPhase === 'configuring'
                ? 'task0'
                : 'brief';

  // Only 3 serene tones: calm (neutral) | watching (serene green) | urgent (restraint red)
  const railSpotlightTone =
    isUrgent && (railFocusTarget === 'task0' || railFocusTarget === 'brief')
      ? 'urgent'
      : siblingHasRipple && railFocusTarget === 'task1'
        ? 'urgent'
        : railFocusTarget === 'memo' || anyLive
          ? 'watching'
          : 'calm';

  const railOrbState =
    isUrgent && (railFocusTarget === 'task0' || railFocusTarget === 'brief')
      ? 'urgent'
      : railFocusTarget === 'memo' || syncPulse
        ? 'updated'
        : workingTab || anyLive
          ? 'working'
          : 'idle';

  const railBriefPill = showActiveDecision
    ? '1 项待拍板'
    : isBuffered
      ? '专注暂存 1'
      : st.siblingSynced && hasApplied
        ? '已对齐'
        : anyLive
          ? `关注 ${connectedKeys.length} 处`
          : '无需分心';

  const railBriefSub = showActiveDecision
    ? '约 10 秒核对 · 含跨任务连线'
    : isBuffered
      ? '深专注免打扰中 · 点此随时收口'
      : st.siblingSynced && hasApplied
        ? '文档与关联任务口径已统一'
        : anyLive
          ? quietSavedCount > 0
            ? `稳妥运行 · 已消化 ${quietSavedCount} 条`
            : '后台监测中 · 稳妥无打扰'
          : '已记住 2 个任务上下文';

  useLayoutEffect(() => {
    const measure = () => {
      const targetEl = railItemRefs.current[railFocusTarget];
      const t0 = railItemRefs.current.task0;
      const t1 = railItemRefs.current.task1;
      if (!targetEl) return;
      const top = targetEl.offsetTop;
      const height = targetEl.offsetHeight;
      const orbTop = Math.round(top + (height - 18) / 2);
      let bridgeTop = 0;
      let bridgeHeight = 0;
      if (t0 && t1) {
        bridgeTop = Math.round(t0.offsetTop + t0.offsetHeight / 2);
        bridgeHeight = Math.max(0, Math.round(t1.offsetTop + t1.offsetHeight / 2 - bridgeTop));
      }
      setRailGeom((prev) =>
        prev.top === top &&
        prev.height === height &&
        prev.orbTop === orbTop &&
        prev.bridgeTop === bridgeTop &&
        prev.bridgeHeight === bridgeHeight
          ? prev
          : { top, height, orbTop, bridgeTop, bridgeHeight },
      );
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [railFocusTarget, railOpen, scenarioId, st.autoNotes.length, isUrgent, st.siblingSynced, hasApplied, st.activeTask]);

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

  // Measure exact desktop seam X & dynamic Y for the free-floating Spatial Seam Orb
  const impactFirstTab = st.evaluation?.impactTabIds?.[0] || null;
  const seamTargetRatio =
    showActiveDecision && impactFirstTab
      ? impactFirstTab === st.activeTab
        ? 0.28
        : 0.74
      : 0.46;

  useLayoutEffect(() => {
    const measureSeam = () => {
      const stage = deskStageRef.current;
      const kimiEl = kimiWinRef.current;
      const extEl = stage?.querySelector('[data-ext-desktop]');
      if (!stage || !kimiEl || !extEl || window.innerWidth <= 840 || popup) {
        setSeamPos((p) => (p.visible ? { ...p, visible: false } : p));
        return;
      }
      const sr = stage.getBoundingClientRect();
      const kr = kimiEl.getBoundingClientRect();
      const er = extEl.getBoundingClientRect();
      const x = Math.round((kr.right + er.left) / 2 - sr.left);
      const y = Math.round(sr.height * seamTargetRatio);
      setSeamPos((prev) =>
        prev.x === x && prev.y === y && prev.visible
          ? prev
          : { x, y, visible: true },
      );
    };
    measureSeam();
    window.addEventListener('resize', measureSeam);
    return () => window.removeEventListener('resize', measureSeam);
  }, [seamTargetRatio, popup, railOpen, scenarioId]);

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
      connected={st.connected}
      getTabEdgeState={getTabEdgeState}
      evaluationHeadline={st.evaluation?.headline || ''}
      isTabStale={isTabStale}
      workingTab={workingTab}
      dragging={dragging}
      hotTab={hotTab}
      spotlightTab={spotlightTab}
      makeDropProps={makeDropProps}
      onReadOnce={(tabId) => readTab(tabId, undefined, false, scenarioId, true)}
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
          {showDesignNotesLink && (
            <a href="./proposal.html" className="top-btn ghost-link">
              <FileText size={13} />
              <span>设计说明</span>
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

      {/* Main Dual-Window Canvas with Spatial Seam Corridor */}
      <main className={`desk-stage ${popup ? 'popped' : ''}`} ref={deskStageRef}>
        {/* LEFT WINDOW: Kimi Work */}
        <section className="kimi-window" ref={kimiWinRef} aria-label="Kimi Work 主工作台">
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

              <div className="rail-track" ref={railTrackRef} style={primaryTheme}>
                {/* Single Roaming Ambient Spotlight Wash behind the Agent's focused sidebar region */}
                <div
                  className={`rail-spotlight tone-${railSpotlightTone}`}
                  data-rail-spotlight={railFocusTarget}
                  aria-hidden="true"
                  style={{
                    transform: `translate3d(0, ${railGeom.top}px, 0)`,
                    height: `${railGeom.height}px`,
                  }}
                />

                {/* Delicate Vertical Cross-Session Context Bridge connecting Primary <-> Sibling Task */}
                {showContextBridge && railGeom.bridgeHeight > 0 && (
                  <div
                    className={`rail-context-bridge ${syncPulse ? 'synced' : 'urgent'}`}
                    aria-hidden="true"
                    style={{
                      top: `${railGeom.bridgeTop}px`,
                      height: `${railGeom.bridgeHeight}px`,
                    }}
                  />
                )}

                {/* Single Living Personal Agent Mini Orb gliding along the left ambient lane */}
                <button
                  type="button"
                  className={`rail-roaming-orb tone-${railSpotlightTone}`}
                  data-rail-roaming-orb
                  aria-label="打开今日留意注意力简报"
                  title={
                    railFocusTarget === 'memo'
                      ? 'Kimi 刚刚把常规动态整理进实时资料备忘'
                      : railFocusTarget === 'task0' && isUrgent
                        ? '检测到影响结论的变化，点此查看简报或拍板'
                        : railFocusTarget === 'task1'
                          ? `已把最新口径同步至「${scenario.tasks[1].name}」`
                          : '点击查看今日留意 · 注意力简报'
                  }
                  style={{ transform: `translate3d(0, ${railGeom.orbTop}px, 0)` }}
                  onClick={() => {
                    if (isUrgent && railFocusTarget === 'task0') setDrawer('brief');
                    else if (railFocusTarget === 'memo') setDrawer('memo');
                    else setDrawer('brief');
                  }}
                >
                  <Orb
                    size={18}
                    state={railOrbState}
                    color={primaryColorObj.key}
                    theme={orbTheme}
                    trackCursor={false}
                  />
                </button>

                {/* Minimal Top Personal Agent Attention Entry */}
                <button
                  type="button"
                  ref={(el) => {
                    railItemRefs.current.brief = el;
                  }}
                  data-open-brief
                  className={`rail-attention-card tone-${isUrgent ? 'urgent' : anyLive ? 'watching' : 'calm'} ${drawer === 'brief' ? 'is-open' : ''} ${railFocusTarget === 'brief' ? 'has-orb' : ''}`}
                  onClick={() => setDrawer(drawer === 'brief' ? '' : 'brief')}
                >
                  <span className={`rail-lane-dot brief-dot ${isUrgent ? 'urgent' : anyLive ? 'watching' : ''}`} />
                  <div className="rail-brief-copy">
                    <div className="rail-brief-top">
                      <b>今日留意</b>
                      <em className={`rail-brief-pill ${isUrgent ? 'urgent' : anyLive ? 'watching' : ''}`}>
                        {railBriefPill}
                      </em>
                    </div>
                    <span className="rail-brief-sub">{railBriefSub}</span>
                  </div>
                </button>

                <div className="rail-sec">正式交付稿</div>
                <button type="button" className="rail-row project" onClick={() => setDrawer('docs')}>
                  <Folder size={13} className="rail-folder-ic" />
                  <span>{scenario.project}</span>
                </button>
                {formalDocs.map((doc) => {
                  const updated = doc.text !== scenario.initialDocs[doc.id].text;
                  const impacted = Boolean(isUrgent && st.evaluation?.impacts?.some((i) => i.id === doc.id));
                  const activeHere = drawer === 'doc-detail' && activeDocId === doc.id;
                  return (
                    <button
                      key={doc.id}
                      type="button"
                      data-open-doc={doc.id}
                      className={`rail-row doc minimal ${impacted ? 'doc-impacted' : updated ? 'doc-updated' : ''} ${activeHere ? 'doc-active' : ''}`}
                      title={`点击查看「${doc.docTitle}」原文与守护状态`}
                      onClick={() => openDocDetail(doc.id)}
                    >
                      <span className={`rail-doc-pip ${impacted ? 'urgent' : updated ? 'ok' : ''}`} />
                      <span>{doc.docTitle.split('·')[0].trim()}</span>
                      {impacted ? (
                        <em className="doc-mini-flag">波及</em>
                      ) : updated ? (
                        <Check size={12} className="doc-ok" />
                      ) : null}
                    </button>
                  );
                })}

                {/* Auto-growing live knowledge memo: calm neutral by default, flashes emerald briefly on new filing */}
                <button
                  type="button"
                  ref={(el) => {
                    railItemRefs.current.memo = el;
                  }}
                  data-open-auto-notes
                  className={`rail-row doc auto-memo ${memoFlash ? 'just-updated' : ''} ${drawer === 'memo' ? 'doc-active' : ''} ${railFocusTarget === 'memo' ? 'has-orb' : ''}`}
                  title="每接入或检测到新资料，Kimi 自动整理到这里"
                  onClick={() => setDrawer('memo')}
                >
                  <span className={`rail-lane-dot memo-dot ${memoFlash || memoPulse ? 'watching' : ''}`} />
                  <span>实时资料备忘</span>
                  <em className="auto-count-pill" data-auto-notes-count>
                    自动·{st.autoNotes.length}
                  </em>
                </button>

                <div className="rail-sec">同项目任务</div>
                {scenario.tasks.map((task) => {
                  const isSelected = st.activeTask === task.id;
                  const isPrimary = task.id === 0;
                  const statusVal = isPrimary ? primaryTextStatus : siblingTextStatus;
                  const blinkingDot = isPrimary && anyLive && !isUrgent;
                  const refKey = isPrimary ? 'task0' : 'task1';
                  const hasOrbHere = railFocusTarget === refKey;

                  return (
                    <button
                      key={task.id}
                      type="button"
                      ref={(el) => {
                        railItemRefs.current[refKey] = el;
                      }}
                      data-task-id={task.id}
                      data-task-status={statusVal}
                      className={`rail-row task status-${statusVal} ${isSelected ? 'selected' : ''} ${hasOrbHere ? 'has-orb' : ''}`}
                      aria-current={isSelected ? 'page' : undefined}
                      onClick={() => patchWorld(scenarioId, { activeTask: task.id })}
                    >
                      <span className={`task-dot st-${statusVal} ${blinkingDot ? 'dot-working' : ''}`} />
                      <span className="task-name-text">{task.name}</span>
                      {isPrimary && primaryTextStatus === 'urgent' && (
                        <em className="status-tag urgent" title="外部变化动摇核心假设，需你拍板">
                          待拍板
                        </em>
                      )}
                      {isPrimary && primaryTextStatus === 'watching' && (
                        <em className="status-tag watching" title="正在后台持续关注外部窗口，目前稳妥">
                          关注中
                        </em>
                      )}
                      {!isPrimary && st.siblingSynced && hasApplied && (
                        <em className="status-tag neutral-done" title="已随主任务对齐最新口径">
                          已对齐
                        </em>
                      )}
                      {!isPrimary && !st.siblingSynced && isUrgent && (
                        <em className="status-tag urgent-soft" title="同项目主任务结论有变，建议同步此关联任务">
                          需同步
                        </em>
                      )}
                    </button>
                  );
                })}
              </div>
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
                className={`phase-pill ${isUrgent ? 'urgent' : anyLive ? 'watching' : ''}`}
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
                      className={`message-card-wrap ${isCardHighlighted ? 'is-highlighted' : ''} ${showActiveDecision ? 'is-urgent' : ''}`}
                      data-conclusion-card
                    >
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
                                拖右侧缝隙小球到外窗，或点右侧调整习惯
                              </span>
                              <button
                                type="button"
                                data-activate-agent
                                className="btn-activate"
                                onClick={() => activateAgent()}
                              >
                                调整习惯 <ChevronRight size={13} />
                              </button>
                            </div>
                          )}

                          {showActiveDecision && st.evaluation && (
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

                    {/* STATE 02: Clean Stacked Tactile Setup Card (Personal Memory Proposal) */}
                    {st.agentPhase === 'configuring' && (
                      <div className="config-panel" data-config-panel>
                        <div className="config-head">
                          <div className="config-head-l">
                            <b>已按你的目标和习惯拟好方案</b>
                            <span className="cfg-memory-pill">个人上下文</span>
                          </div>
                          <button
                            type="button"
                            className="btn-ghost"
                            onClick={() => patchWorld(scenarioId, { agentPhase: 'idle' })}
                          >
                            收起
                          </button>
                        </div>
                        <p className="cfg-habit-note">{scenario.personalHabit}</p>

                        {/* Section 1: Interactive Source Scope */}
                        <div className="cfg-block">
                          <div className="cfg-block-head">
                            <span className="cfg-k">能看哪些资料</span>
                            <span className="cfg-sub">点选或直接拖中间悬浮球到右窗</span>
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
                              <span className="cfg-rules-tag">已记住的习惯</span>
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
                            <button type="button" className="btn-inline" onClick={() => setDrawer('memo')}>
                              看备忘
                            </button>
                          </div>
                        )}

                        {st.autoNotes.length > 1 && (
                          <button type="button" className="auto-notes-strip clickable" onClick={() => setDrawer('memo')}>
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
                            <span className="snoozed-text">待你拍板：{st.evaluation.cueHeadline}</span>
                            <ChevronRight size={14} />
                          </button>
                        )}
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

                    {/* Primary detected decision-worthy change while user is in sibling task (suppressed if Focus Shield ON) */}
                    {showActiveDecision && st.evaluation ? (
                      <div className="cross-card-wrap" style={primaryTheme} data-cross-task-cue>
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
                        <button type="button" onClick={() => setDrawer('memo')}>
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
                  placeholder="继续问 Kimi，或拖右侧缝隙小球去外部窗口…"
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
              activeDocId={activeDocId}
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
              onOpenReview={() => setDrawer('review')}
              onOpenMemo={() => setDrawer('memo')}
              onOpenDoc={openDocDetail}
              onSaveDocText={saveDocText}
              onRunSelfCheck={runSelfCheck}
              onSyncSibling={syncSiblingDirectly}
              onToggleFocusShield={toggleFocusShield}
              onSpotlightSource={triggerSpotlight}
              selfChecking={selfChecking}
              siblingHasRipple={siblingHasRipple}
            />
          )}
        </section>

        {/* FREE-FLOATING SPATIAL SEAM ORB: hovers in the desktop gap between Kimi Work & 3 External Windows */}
        {seamPos.visible && (
          <div
            data-seam-orb
            className={`seam-orb-host tone-${showActiveDecision ? 'urgent' : anyLive ? 'watching' : 'calm'} ${dragging ? 'is-dragging' : ''} ${drawer ? 'is-hidden' : ''}`}
            style={{ left: `${seamPos.x}px`, top: `${seamPos.y}px` }}
          >
            <div className="seam-orb-float">
              <span className="seam-glass-ring" aria-hidden="true" />
              <DraggableOrb
                size={46}
                state={
                  showActiveDecision
                    ? 'urgent'
                    : workingTab
                      ? 'working'
                      : anyLive
                        ? 'updated'
                        : 'idle'
                }
                color={primaryColorObj.key}
                theme={orbTheme}
                dragging={dragging}
                onDragState={setDragging}
                onHotTab={setHotTab}
                onLand={handleDropLand}
                onClickAction={() => {
                  if (showActiveDecision) setDrawer('review');
                  else setDrawer('brief');
                }}
                ariaLabel={showActiveDecision ? '点击查看流光拍板建议，或拖动到右侧窗口' : '拖动中间悬浮球到右侧任意窗口关注'}
                title={showActiveDecision ? '点我拍板，或继续拖去右侧其他窗口' : '拖我到右侧任意窗口开始关注，或点我看今日留意'}
                className="seam-orb-btn"
              />
            </div>
            <span className="seam-orb-ground" aria-hidden="true" />
            <button
              type="button"
              className={`seam-glass-tip ${showActiveDecision ? 'urgent' : isBuffered ? 'shield' : connectedKeys.length > 0 ? 'quiet-hover' : ''}`}
              onClick={() => {
                if (showActiveDecision) setDrawer('review');
                else setDrawer('brief');
              }}
            >
              {showActiveDecision
                ? '待拍板 →'
                : isBuffered
                  ? '专注暂存 1'
                  : connectedKeys.length > 0
                    ? '继续拖 / 简报'
                    : '拖去右窗'}
            </button>
          </div>
        )}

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
