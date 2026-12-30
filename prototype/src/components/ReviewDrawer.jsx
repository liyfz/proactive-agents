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
} from 'lucide-react';
import { ALERT_LEVELS } from '../scenarios/engine';
import { ImpactGraph } from './ImpactGraph';
import { Orb } from '../Orb';

export function ReviewDrawer({
  style,
  orbColor = 'blue',
  orbTheme = 'winter',
  mode,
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

  useEffect(() => {
    setSelectedIds(Object.fromEntries(impacts.map((imp) => [imp.id, true])));
    setDraftEdits(Object.fromEntries(impacts.map((imp) => [imp.id, imp.proposedText])));
  }, [ev?.headline, ev?.summary, scenario.id]);

  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
  }, [mode]);

  const titles = {
    review: '核对变化与修改建议',
    boundaries: '跟进偏好与权限',
    log: '自动跟进记录',
    docs: '项目文档与实时备忘',
    help: '使用与状态说明',
  };

  const selectedCount = impacts.filter((imp) => selectedIds[imp.id]).length;
  const connectedKeys = Object.keys(state.connected);

  function toggleImpact(id) {
    setSelectedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  return (
    <div className="drawer-layer" style={style}>
      <button type="button" className="drawer-scrim" aria-label="关闭抽屉" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-label={titles[mode]}>
        <div className="drawer-head">
          <div className="drawer-head-left">
            <Orb
              size={24}
              state={ev?.status === 'impact' ? 'urgent' : 'idle'}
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
          {mode === 'review' && ev && (
            <>
              <div className="review-lead">
                <h3>{ev.headline}</h3>
              </div>

              <ImpactGraph evaluation={ev} selectedIds={selectedIds} onToggleImpact={toggleImpact} />

              {impacts.length > 0 && (
                <div className="diff-section">
                  {impacts.map((imp) => {
                    const enabled = Boolean(selectedIds[imp.id]);
                    const isSibling = imp.kind === 'sibling_task';
                    return (
                      <div
                        key={imp.id}
                        className={`diff-card ${isSibling ? 'sibling-diff' : ''} ${enabled ? '' : 'skipped'}`}
                      >
                        <div className="diff-card-head">
                          <b>
                            {isSibling ? <GitBranch size={14} /> : <FileText size={14} />} {imp.docTitle}
                            {isSibling && <em className="sibling-pill">同项目关联任务</em>}
                          </b>
                          <small>{enabled ? imp.section : '已取消勾选，暂不改动'}</small>
                        </div>
                        {enabled && (
                          <>
                            <div className="diff-old">
                              <span>{isSibling ? '关联任务当前内容' : '正式原稿'}</span>
                              <s>{imp.oldText}</s>
                            </div>
                            <div className="diff-new">
                              <span>{isSibling ? '建议联动更新（可直接编辑）' : '建议修改（可直接编辑）'}</span>
                              <textarea
                                rows={3}
                                aria-label={`编辑${imp.docTitle}`}
                                value={draftEdits[imp.id] ?? imp.proposedText}
                                onChange={(e) =>
                                  setDraftEdits((prev) => ({ ...prev, [imp.id]: e.target.value }))
                                }
                              />
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}

                  <label className="learn-check">
                    <input
                      type="checkbox"
                      checked={state.learnedPreference}
                      onChange={onToggleLearn}
                    />
                    <span>记住这次判断标准，以后按同样方式提醒我</span>
                  </label>
                </div>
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

          {mode === 'boundaries' && (
            <>
              <div className="boundary-block">
                <div className="boundary-num">01 · Kimi 能看哪些外部资料</div>
                {connectedKeys.length === 0 ? (
                  <div className="empty-box">还没有连接外部资料。把左边小球拖到右侧网页、文档或文件夹即可只看那一处。</div>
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
                            <small>{info.live ? '正在自动帮你盯着新变化' : '仅读取了一次'}</small>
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
                <div className="boundary-num">03 · 哪些可以自动整理，哪些必须问我</div>
                <div className="setting-line">
                  <BookOpen size={15} />
                  <span>外部应用只读，只看你拖入小球的页面或目录</span>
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
                  <span>结论受影响时，提前拟好修改建议供我核对</span>
                  <span className="switch" />
                </button>
                <div className="safety-box">
                  <ShieldCheck size={16} />
                  <span>正式文档和同项目关联任务绝不私自改动，必须经你确认才写入，且随时可撤销。</span>
                </div>
              </div>
            </>
          )}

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

          {mode === 'docs' && (
            <>
              <div className="docs-head-note">
                <span>{scenario.project}</span>
                {state.appliedHistory.length > 0 && (
                  <button type="button" className="btn-soft-sm" data-undo-btn onClick={onUndo}>
                    <Undo2 size={13} /> 撤销上次更新
                  </button>
                )}
              </div>

              {/* Section A: Automated Live Knowledge Memo (grows automatically with external inputs) */}
              <div className="auto-memo-section" data-auto-memo-panel>
                <div className="docs-sec-head">
                  <b>
                    <Sparkles size={14} /> 实时资料备忘（随输入自动整理）
                  </b>
                  <span className="auto-pill-lg">已自动整理 {state.autoNotes.length} 条</span>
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

              {/* Section B: Formal Docs & Linked Sibling Task (always human-confirmed) */}
              <div className="docs-sec-head" style={{ marginTop: 18 }}>
                <b>
                  <ShieldCheck size={14} /> 正式文档与关联任务（改前必须问我）
                </b>
              </div>
              {Object.values(state.docs).map((doc) => {
                const orig = scenario.initialDocs[doc.id];
                const changed = doc.text !== orig.text;
                const isSibling = doc.kind === 'sibling_task';
                return (
                  <article
                    key={doc.id}
                    className={`doc-sheet ${changed ? 'updated' : ''} ${isSibling ? 'sibling-sheet' : ''}`}
                  >
                    <div className="doc-sheet-top">
                      <b>
                        {isSibling ? <GitBranch size={14} /> : <FileText size={15} />} {doc.docTitle}
                      </b>
                      <span className={`doc-state ${changed ? 'updated' : ''}`}>
                        {changed ? (isSibling ? '已联动更新' : '已确认更新') : isSibling ? '同项目关联任务' : '初稿'}
                      </span>
                    </div>
                    <small>{doc.section}</small>
                    <p>{doc.text}</p>
                  </article>
                );
              })}
            </>
          )}

          {mode === 'help' && (
            <div className="help-body">
              <h3>快速上手说明</h3>
              <ol>
                <li>
                  <b>让 Kimi 开始帮你盯着</b>：左滑结论卡片（或点「让 Kimi 帮盯」），选好能看哪些资料、什么算重要、什么时候提醒你。
                </li>
                <li>
                  <b>把小球拖进右侧外部应用</b>：支持网页（Chrome）、协作文档（Google Docs）、本地文件夹（Finder）与笔记库（Obsidian）。连接越多，左侧「实时资料备忘」就会越自动帮你整理与交叉核对。
                </li>
                <li>
                  <b>绿字静默，红字提醒，关联任务一起同步</b>：普通变化只自动记进备忘（侧栏变绿不打扰）；影响结论时外部画布与侧栏同步变红，在 Kimi 窗内就能对照右侧原文，一并更新正式文档与同项目关联任务。
                </li>
                <li>
                  <b>小球随境外观</b>：点击顶部任务名旁的小球下拉按钮，可切换「冬日微雪抖雪 / 圣诞帽 / 深夜打哈欠 / 自动感应」。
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
                  onApplyChanges(updates);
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
