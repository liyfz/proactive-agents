import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Check,
  Undo2,
  ShieldCheck,
  BookOpen,
  FileText,
  CalendarDays,
  BellOff,
  BellRing,
  CheckCircle2,
  Info,
  Link2,
  Sparkles,
  GitBranch,
  ArrowRight,
  Clock,
  RefreshCw,
} from 'lucide-react';
import { ALERT_LEVELS } from '../scenarios/engine';
import { ImpactGraph } from './ImpactGraph';
import { Orb } from '../Orb';

export function ReviewDrawer({
  style,
  orbColor = 'blue',
  orbTheme = 'winter',
  mode,
  activeDocId = null,
  scenario,
  state,
  onClose,
  onApplyChanges,
  onKeepOriginal,
  onUndo,
  onChangeAlertLevel,
  onChangeUntil,
  onToggleDraft,
  onToggleAutoNotes,
  onRemoveSource,
  onToggleLearn,
  onOpenReview,
  onOpenMemo,
  onOpenDoc,
  onSaveDocText,
  onRunSelfCheck,
  onSyncSibling,
  onToggleFocusShield,
  onSpotlightSource,
  selfChecking = false,
  siblingHasRipple = false,
}) {
  const closeRef = useRef(null);
  const ev = state.evaluation;
  const impacts = ev?.impacts || [];

  const [selectedIds, setSelectedIds] = useState(() =>
    Object.fromEntries(impacts.map((imp) => [imp.id, true])),
  );
  const [draftEdits, setDraftEdits] = useState(() =>
    Object.fromEntries(impacts.map((imp) => [imp.id, imp.proposedText])),
  );
  const [draftAnnotations, setDraftAnnotations] = useState(() => ({ ...(state.docAnnotations || {}) }));
  const [docEditText, setDocEditText] = useState('');

  useEffect(() => {
    setSelectedIds(Object.fromEntries(impacts.map((imp) => [imp.id, true])));
    setDraftEdits(Object.fromEntries(impacts.map((imp) => [imp.id, imp.proposedText])));
    setDraftAnnotations({ ...(state.docAnnotations || {}) });
  }, [ev?.headline, ev?.summary, scenario.id]);

  const activeDoc = activeDocId ? state.docs[activeDocId] : null;
  useEffect(() => {
    if (mode === 'doc-detail' && activeDoc) {
      setDocEditText(activeDoc.text);
    }
  }, [mode, activeDocId, activeDoc?.text]);

  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
  }, [mode, activeDocId]);

  const titles = {
    brief: '今日留意 · 注意力简报',
    review: '核对变化与修改建议',
    boundaries: '关注偏好与权限',
    log: '自动跟进记录',
    memo: '实时资料备忘',
    docs: `${scenario.project} · 项目文档`,
    'doc-detail': activeDoc ? activeDoc.docTitle : '正式文档预览',
    help: '使用与状态说明',
  };

  const selectedCount = impacts.filter((imp) => selectedIds[imp.id]).length;
  const connectedKeys = Object.keys(state.connected);
  const anyLive = connectedKeys.some((k) => state.connected[k]?.live);
  const isUrgent = Boolean(state.pendingCue && ev?.status === 'impact');
  const hasApplied = state.appliedHistory.length > 0;
  const quietNotes = state.autoNotes.filter((n) => n.kind === 'quiet');
  const quietSavedCount = quietNotes.length;

  // Clean 2-color tone: urgent (red) | watching (green) | calm (neutral)
  const briefTone = isUrgent ? 'urgent' : anyLive ? 'watching' : 'calm';

  function toggleImpact(id) {
    setSelectedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  const activeDocOrig = activeDocId ? scenario.initialDocs[activeDocId] : null;
  const activeDocChanged = Boolean(activeDoc && activeDocOrig && activeDoc.text !== activeDocOrig.text);
  const activeDocImpact =
    isUrgent && activeDocId ? impacts.find((imp) => imp.id === activeDocId) : null;
  const activeDocNote = activeDocId ? state.docAnnotations?.[activeDocId] : '';

  return (
    <div className="drawer-layer" style={style}>
      <button type="button" className="drawer-scrim" aria-label="关闭抽屉" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-label={titles[mode]}>
        <div className="drawer-head">
          <div className="drawer-head-left">
            <Orb
              size={24}
              state={isUrgent ? 'urgent' : anyLive ? 'updated' : 'idle'}
              color={orbColor}
              theme={orbTheme}
              trackCursor={false}
            />
            <span>{titles[mode]}</span>
          </div>
          <button ref={closeRef} type="button" className="icon" aria-label="关闭面板" onClick={onClose}>
            <X />
          </button>
        </div>

        <div className="drawer-body">
          {/* ==================== ATTENTION BRIEF (今日留意) ==================== */}
          {mode === 'brief' && (
            <div className="brief-panel" data-brief-panel>
              <button
                type="button"
                role="switch"
                aria-checked={Boolean(state.focusShield)}
                data-focus-shield-toggle
                className={`focus-shield-bar ${state.focusShield ? 'on' : ''}`}
                onClick={onToggleFocusShield}
              >
                <div className="focus-shield-copy">
                  <b>
                    <BellOff size={13} /> 专注护盾（深专注免打扰）
                  </b>
                  <small>
                    {state.focusShield
                      ? '已开启：连关键变化也暂存这里，不弹窗打断你'
                      : '开启后，深专注期间一切提醒都会暂存至此统一收口'}
                  </small>
                </div>
                <span className="switch" />
              </button>

              <div className={`brief-hero tone-${briefTone}`}>
                <div className="brief-hero-top">
                  <b>
                    {isUrgent
                      ? state.focusShield
                        ? '专注期间为你暂存了 1 项拍板'
                        : '现在只需你拍板 1 件事'
                      : state.siblingSynced && hasApplied
                        ? '全部已对齐，安心做手头的事'
                        : anyLive
                          ? `正在关注 ${connectedKeys.length} 处来源，目前一切稳妥`
                          : '已记住项目上下文，暂无需要分心的事'}
                  </b>
                  <span className={`brief-pill tone-${briefTone}`}>
                    {isUrgent
                      ? ev?.verifyEstimate || '约 10 秒'
                      : state.siblingSynced && hasApplied
                        ? '已对齐'
                        : anyLive
                          ? '关注中'
                          : scenario.deadline}
                  </span>
                </div>
                <p>
                  {isUrgent
                    ? '其余常规动态与未核实噪音已自动过滤进备忘，下面把影响结论的变化翻译成一句话供你从容拍板。'
                    : state.siblingSynced && hasApplied
                      ? `正式文档与同项目「${scenario.tasks[1].name}」已使用同一套最新口径，随时可撤销。`
                      : '柔和青绿代表 Kimi 正在后台替你守着且一切稳妥；动摇结论时会以流光玻璃轻提醒你拍板。'}
                </p>
              </div>

              {isUrgent && ev && (
                <div className="brief-decision-card" data-brief-decision>
                  <div className="brief-sec-label urgent">
                    <i /> 需要你拍板 · 翻译成人话
                  </div>
                  <h4>{ev.decisionPrompt || ev.cueHeadline}</h4>
                  <p className="brief-decision-sub">
                    波及 2 份正式文档与同项目「{scenario.tasks[1].name}」，可在窗内对照右侧原文逐项改稿或加批注。
                  </p>
                  <div className="cue-actions">
                    <button
                      type="button"
                      className="btn-primary"
                      data-brief-open-review
                      onClick={onOpenReview}
                    >
                      核对并拍板 <ArrowRight size={14} />
                    </button>
                    <button type="button" className="btn-ghost" onClick={onKeepOriginal}>
                      先保留原稿
                    </button>
                  </div>
                </div>
              )}

              <div className={`brief-card ${siblingHasRipple ? 'is-ripple' : ''}`}>
                <div className="brief-card-head">
                  <b>
                    <GitBranch size={14} /> 跨任务 Context 自动衔接
                  </b>
                  <span className={`brief-tag ${state.siblingSynced ? 'neutral-ok' : isUrgent || siblingHasRipple ? 'red' : ''}`}>
                    {state.siblingSynced ? '已对齐口径' : isUrgent || siblingHasRipple ? '需同步口径' : '共享基线中'}
                  </span>
                </div>
                <div className="brief-context-chain">
                  <span>{scenario.tasks[0].name}</span>
                  <ArrowRight size={12} />
                  <span>{scenario.tasks[1].name}</span>
                </div>
                <p>
                  {state.siblingSynced
                    ? `已把最新结论同步给「${scenario.tasks[1].name}」，不用再去另一个对话重复交代背景。`
                    : isUrgent || siblingHasRipple
                      ? `已识别「${scenario.tasks[1].name}」依赖同一核心假设；拍板后一键同步过去，免去跨窗口复制背景。`
                      : `两个任务共享本项目核心假设；一旦主任务结论变化，侧栏会自动连线提示「${scenario.tasks[1].name}」。`}
                </p>
                {siblingHasRipple && !isUrgent && (
                  <button type="button" className="btn-soft-sm" style={{ marginTop: 8 }} onClick={onSyncSibling}>
                    一键对齐「{scenario.tasks[1].name}」
                  </button>
                )}
              </div>

              <div className="brief-card">
                <div className="brief-card-head">
                  <b>
                    <Sparkles size={14} /> 已替你消化，不必分心
                  </b>
                  <button type="button" className="btn-inline" onClick={onOpenMemo}>
                    看备忘（{state.autoNotes.length}）
                  </button>
                </div>
                <p>
                  {quietNotes[0]?.title || '常规公告、未证实传闻和同批复测将自动沉淀进「实时资料备忘」，不打断专注。'}
                </p>
              </div>

              <div className="brief-card followup">
                <div className="brief-card-head">
                  <b>
                    <Clock size={14} /> 按你的节奏主动跟进
                  </b>
                  <span className="brief-tag">{scenario.deadline}</span>
                </div>
                <p>{scenario.followUpPlan}</p>
                <div className="brief-habit-line">{scenario.personalHabit}</div>

                <div className="brief-selfcheck-row">
                  <button
                    type="button"
                    className="btn-soft-sm"
                    data-run-selfcheck
                    disabled={selfChecking}
                    onClick={onRunSelfCheck}
                  >
                    <RefreshCw size={12} className={selfChecking ? 'spin-ic' : ''} />
                    <span>{selfChecking ? '正在交叉核对两项任务口径…' : '立即做一次口径自检（无外部新消息也能查）'}</span>
                  </button>
                </div>

                {state.selfCheckResult && (
                  <div
                    className={`selfcheck-result kind-${state.selfCheckResult.kind}`}
                    data-selfcheck-result
                  >
                    <div className="selfcheck-top">
                      <b>{state.selfCheckResult.title}</b>
                      <time>{state.selfCheckResult.time}</time>
                    </div>
                    <p>{state.selfCheckResult.detail}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ==================== UNIFIED REVIEW & ANNOTATION CHAIN ==================== */}
          {mode === 'review' && ev && (
            <>
              <div className="review-lead">
                <h3>{ev.headline}</h3>
                <p className="review-lead-sub">
                  每张卡片直接标出核心改动；你可以逐项勾选改稿、写一条批注，或直接取消勾选保持原样。
                </p>
              </div>

              <ImpactGraph
                evaluation={ev}
                selectedIds={selectedIds}
                onToggleImpact={toggleImpact}
                draftEdits={draftEdits}
                onEditDraft={(id, val) => setDraftEdits((prev) => ({ ...prev, [id]: val }))}
                annotations={draftAnnotations}
                onChangeAnnotation={(id, val) => setDraftAnnotations((prev) => ({ ...prev, [id]: val }))}
                onSpotlightSource={onSpotlightSource}
              />

              {impacts.length > 0 && (
                <label className="learn-check">
                  <input
                    type="checkbox"
                    checked={state.learnedPreference}
                    onChange={onToggleLearn}
                  />
                  <span>记住这次判断标准，以后按同样方式提醒我</span>
                </label>
              )}

              <details className="evidence-collapse">
                <summary>查看原始依据（{ev.evidenceItems.length} 条）</summary>
                <div className="evidence-list">
                  {ev.evidenceItems.map((item, idx) => (
                    <div key={idx} className={`ev-row ${item.relevant ? 'hit' : 'filtered'}`}>
                      <div className="ev-row-top">
                        <b>{item.source}</b>
                        <span>{item.badge}</span>
                      </div>
                      <p>{item.text}</p>
                    </div>
                  ))}
                </div>
              </details>
            </>
          )}

          {/* ==================== DEDICATED FORMAL DOCUMENT PREVIEW ==================== */}
          {mode === 'doc-detail' && activeDoc && (
            <div className="doc-detail-panel" data-doc-detail-panel={activeDoc.id}>
              <div className="doc-detail-meta">
                <span className="doc-protect-pill">
                  <ShieldCheck size={12} /> 正式交付稿 · 改前必问
                </span>
                <span className="doc-sec-tag">{activeDoc.section}</span>
              </div>

              {activeDocImpact ? (
                <div className="doc-alert-banner">
                  <div className="doc-alert-top">
                    <b>这份正式稿的前提已被外部变化波及</b>
                    <button type="button" className="btn-primary" onClick={onOpenReview}>
                      去核对并拍板 <ArrowRight size={13} />
                    </button>
                  </div>
                  <div className="dc-delta-line compact">
                    <s>{activeDocImpact.deltaBefore}</s>
                    <ArrowRight size={11} className="dc-delta-arrow" />
                    <strong>{activeDocImpact.deltaAfter}</strong>
                  </div>
                </div>
              ) : activeDocChanged ? (
                <div className="doc-synced-banner">
                  <span>
                    <CheckCircle2 size={14} /> 已按你的确认更新此正式稿
                  </span>
                  {hasApplied && (
                    <button type="button" className="btn-soft-sm" data-undo-btn onClick={onUndo}>
                      <Undo2 size={12} /> 撤销修改
                    </button>
                  )}
                </div>
              ) : (
                <div className="doc-guard-banner">
                  <p>
                    Kimi 正在替你守着这份正式稿的核心前提：<b>{scenario.introSubtitle}</b>
                    {connectedKeys.length > 0
                      ? ` 目前已连接 ${connectedKeys.length} 处外部来源持续关注。`
                      : ' 把小球拖到右侧任意外部窗口即可开始守护。'}
                  </p>
                </div>
              )}

              {activeDocNote && (
                <div className="dc-note-chip">
                  <span>我的批注：{activeDocNote}</span>
                </div>
              )}

              {activeDocChanged && activeDocOrig && (
                <div className="diff-old" style={{ marginTop: 10 }}>
                  <span>修改前原稿</span>
                  <s>{activeDocOrig.text}</s>
                </div>
              )}

              <div className="doc-editor-box">
                <div className="doc-editor-head">
                  <b>当前正文（可直接微调）</b>
                  {docEditText.trim() !== activeDoc.text && (
                    <button
                      type="button"
                      className="btn-soft-sm"
                      onClick={() => onSaveDocText(activeDoc.id, docEditText.trim())}
                    >
                      <Check size={12} /> 保存修改
                    </button>
                  )}
                </div>
                <textarea
                  rows={5}
                  value={docEditText}
                  aria-label={`编辑${activeDoc.docTitle}`}
                  onChange={(e) => setDocEditText(e.target.value)}
                />
              </div>

              <div className="doc-detail-foot-links">
                <button type="button" className="btn-inline" onClick={onOpenMemo}>
                  查看「实时资料备忘」（{state.autoNotes.length}）→
                </button>
              </div>
            </div>
          )}

          {/* ==================== DEDICATED LIVE MEMO DRAWER ==================== */}
          {mode === 'memo' && (
            <div className="auto-memo-section" data-auto-memo-panel>
              <div className="docs-head-note">
                <span>每当外部窗口有新动态，Kimi 自动去重归档到这里，不打断你。</span>
                <span className="auto-pill-lg">共 {state.autoNotes.length} 条</span>
              </div>

              {connectedKeys.length > 0 && (
                <div className="auto-overview-card">
                  <div className="auto-src-chips">
                    {connectedKeys.map((k) => {
                      const tab = scenario.tabs.find((t) => t.id === k);
                      return (
                        <span key={k} className="auto-src-chip">
                          <Link2 size={11} /> {tab?.appName} · {tab?.label}
                        </span>
                      );
                    })}
                  </div>
                  <p>{ev?.crossSourceSummary || '已自动同步外部资料，持续为你过滤噪音与核对假设。'}</p>
                </div>
              )}

              <div className="auto-notes-feed">
                {state.autoNotes.map((note) => (
                  <div key={note.id} className={`auto-note-card kind-${note.kind || 'quiet'}`}>
                    <div className="auto-note-top">
                      <b>
                        {note.appName} · {note.source}
                      </b>
                      <span>{note.action}</span>
                    </div>
                    <p>{note.title}</p>
                    <time>{note.time}</time>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ==================== PROJECT OVERVIEW (CLICKING FOLDER ROW) ==================== */}
          {mode === 'docs' && (
            <>
              <div className="docs-head-note">
                <span>点任一正式文档查看全文与守护状态</span>
                {state.appliedHistory.length > 0 && (
                  <button type="button" className="btn-soft-sm" data-undo-btn onClick={onUndo}>
                    <Undo2 size={13} /> 撤销上次更新
                  </button>
                )}
              </div>

              {Object.values(state.docs).map((doc) => {
                const orig = scenario.initialDocs[doc.id];
                const changed = doc.text !== orig.text;
                const isSibling = doc.kind === 'sibling_task';
                const impacted = isUrgent && impacts.some((imp) => imp.id === doc.id);
                return (
                  <article
                    key={doc.id}
                    className={`doc-sheet clickable ${changed ? 'updated' : ''} ${impacted ? 'impacted' : ''}`}
                    onClick={() => !isSibling && onOpenDoc(doc.id)}
                  >
                    <div className="doc-sheet-top">
                      <b>
                        {isSibling ? <GitBranch size={14} /> : <FileText size={15} />} {doc.docTitle}
                      </b>
                      <span className={`doc-state ${impacted ? 'urgent' : changed ? 'updated' : ''}`}>
                        {impacted
                          ? '待拍板'
                          : changed
                            ? isSibling
                              ? '已对齐'
                              : '已更新'
                            : isSibling
                              ? '关联任务'
                              : '正式稿'}
                      </span>
                    </div>
                    <small>{doc.section}</small>
                    <p>{doc.text}</p>
                  </article>
                );
              })}

              <button type="button" className="auto-notes-strip clickable" style={{ marginTop: 12 }} onClick={onOpenMemo}>
                <Sparkles size={13} />
                <span>打开「实时资料备忘」（已自动整理 {state.autoNotes.length} 条）</span>
                <ArrowRight size={13} />
              </button>
            </>
          )}

          {/* ==================== BOUNDARIES & PERMISSIONS ==================== */}
          {mode === 'boundaries' && (
            <>
              <div className="boundary-block">
                <div className="boundary-num">01 · Kimi 正在关注哪些外部窗口</div>
                {connectedKeys.length === 0 ? (
                  <div className="empty-box">还没有连接外部资料。把左边小球拖到右侧任一独立应用窗口即可只看那一处。</div>
                ) : (
                  <div className="source-list">
                    {connectedKeys.map((key) => {
                      const tab = scenario.tabs.find((t) => t.id === key);
                      const info = state.connected[key];
                      return (
                        <div key={key} className="source-row">
                          <Link2 size={14} />
                          <div>
                            <b>
                              {tab?.appName} · {tab?.fullLabel || tab?.label}
                            </b>
                            <small>{info.live ? '绿色关注中 · 持续监测新变化' : '已暂停自动关注'}</small>
                          </div>
                          <button type="button" className="btn-soft-sm" onClick={() => onRemoveSource(key)}>
                            移出
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
                <label className="setting-line">
                  <CalendarDays size={15} />
                  <span>帮我盯到什么时候</span>
                  <select value={state.until} onChange={(e) => onChangeUntil(e.target.value)}>
                    <option value={scenario.deadline}>{scenario.deadline}</option>
                    <option value="本次核对结束">本次核对结束</option>
                    <option value="我手动停止">我手动停止</option>
                  </select>
                </label>
              </div>

              <div className="boundary-block">
                <div className="boundary-num">02 · 什么时候提醒我</div>
                <div className="seg-control">
                  {ALERT_LEVELS.map((lv) => (
                    <button
                      key={lv.id}
                      type="button"
                      data-alert-level={lv.id}
                      aria-pressed={state.alertLevel === lv.id}
                      onClick={() => onChangeAlertLevel(lv.id)}
                    >
                      {lv.label}
                    </button>
                  ))}
                </div>
                <p className="boundary-hint">{ALERT_LEVELS[state.alertLevel].desc}</p>
              </div>

              <div className="boundary-block">
                <div className="boundary-num">03 · 哪些自动消化，哪些必须问我</div>
                <div className="setting-line">
                  <BookOpen size={15} />
                  <span>外部窗口只读，只看你拖入小球的页面或文件夹</span>
                  <Check size={15} className="tail-ok" />
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={state.autoUpdateNotes}
                  className="setting-line clickable"
                  onClick={onToggleAutoNotes}
                >
                  <Sparkles size={15} />
                  <span>普通变化自动写进「实时资料备忘」（不打扰我）</span>
                  <span className="switch" />
                </button>
                <button
                  type="button"
                  role="switch"
                  aria-checked={state.draftEnabled}
                  className="setting-line clickable"
                  onClick={onToggleDraft}
                >
                  <FileText size={15} />
                  <span>结论受影响时，提前拟好修改建议供我拍板</span>
                  <span className="switch" />
                </button>
                <div className="safety-box">
                  <ShieldCheck size={16} />
                  <span>正式文档和同项目关联任务绝不私自改动，必须经你确认才写入，且随时可撤销。</span>
                </div>
              </div>
            </>
          )}

          {/* ==================== ACTIVITY LOG ==================== */}
          {mode === 'log' && (
            <div className="log-list">
              {state.logs.map((entry) => (
                <div key={entry.id} className={`log-item ${entry.interrupted ? 'alert' : 'quiet'}`}>
                  <div className="log-icon">
                    {entry.interrupted ? (
                      <BellRing size={14} />
                    ) : entry.tag === '已更新' ? (
                      <CheckCircle2 size={14} />
                    ) : (
                      <BellOff size={14} />
                    )}
                  </div>
                  <div className="log-content">
                    <div className="log-top">
                      <b>{entry.source}</b>
                      <span className={`log-badge ${entry.interrupted ? 'alert' : 'quiet'}`}>{entry.tag}</span>
                    </div>
                    <p>{entry.outcome}</p>
                    <time>{entry.time}</time>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* ==================== HELP ==================== */}
          {mode === 'help' && (
            <div className="help-body">
              <h3>3 步快速上手</h3>
              <ol>
                <li>
                  <b>把中间悬浮球拖去右窗</b>：右侧 Chrome、Docs、Finder（或 Obsidian）各自独立，把缝隙小球拖进哪扇窗就只授权那一处，点任意小窗可切到上方放大细看。
                </li>
                <li>
                  <b>三态平静信号</b>：<b>柔和翡翠绿 = 关注中</b>（常规更新自动记进「实时资料备忘」）；<b>暖琥珀流光玻璃 = 待拍板</b>（柔和流光替代刺眼报错红，侧栏连线串起受波及文档与关联任务）；平常与拍板对齐后回归<b>平静中性灰</b>。
                </li>
                <li>
                  <b>今日留意、专注护盾与跨窗溯源</b>：点左上角「今日留意」看人话决策、开「专注护盾」免打扰暂存或主动口径自检；拍板抽屉里点「溯源」同步点亮右侧原文，支持行内批注与一键齐步。
                </li>
              </ol>
              <div className="safety-box">
                <Info size={16} />
                <span>案例资料均为虚构示例。原型纯本地运行，点右上角重置图标可随时恢复初态。</span>
              </div>
            </div>
          )}
        </div>

        <footer className="drawer-foot">
          {mode === 'review' && impacts.length > 0 ? (
            <>
              <button type="button" className="btn-soft" onClick={onKeepOriginal}>
                先不改动
              </button>
              <button
                type="button"
                className="btn-primary"
                data-apply-revisions
                disabled={selectedCount === 0}
                onClick={() => {
                  const updates = {};
                  for (const imp of impacts) {
                    if (selectedIds[imp.id]) {
                      updates[imp.id] = (draftEdits[imp.id] ?? imp.proposedText).trim();
                    }
                  }
                  onApplyChanges(updates, draftAnnotations);
                }}
              >
                <Check size={15} /> 确认更新（{selectedCount} 处）
              </button>
            </>
          ) : (
            <button type="button" className="btn-primary" onClick={onClose}>
              完成
            </button>
          )}
        </footer>
      </aside>
    </div>
  );
}
