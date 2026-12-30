import React, { useState, useRef, useLayoutEffect } from 'react';
import {
  ArrowUpRight,
  ArrowLeft,
  Columns2,
  LockKeyhole,
  Lock,
  Plus,
  X,
  FileUp,
  SquarePen,
  CheckCircle2,
  ShieldAlert,
  ChevronDown,
  Globe,
  FileText,
  FolderOpen,
  FileSpreadsheet,
  BookOpen,
  Sparkles,
} from 'lucide-react';
import { Orb } from '../Orb';
import {
  formatLabLines,
  parseLabLines,
  formatSupplyLines,
  parseSupplyLines,
} from '../scenarios/engine';

export function WindowLights() {
  return (
    <span className="wlights" aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  );
}

function AppIcon({ appType, size = 13 }) {
  if (appType === 'browser') return <Globe size={size} className="app-ic browser" />;
  if (appType === 'docs') return <FileText size={size} className="app-ic docs" />;
  if (appType === 'obsidian') return <BookOpen size={size} className="app-ic obsidian" />;
  return <FolderOpen size={size} className="app-ic finder" />;
}

function BulkEditModal({ title, hint, placeholder, initialRaw, onSave, onClose }) {
  const [raw, setRaw] = useState(initialRaw);
  const [err, setErr] = useState('');
  const fileRef = useRef(null);

  async function onFile(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 200000 || !/\.(txt|md)$/i.test(f.name)) {
      setErr('请选择小于 200KB 的 TXT 或 Markdown 文件。');
      return;
    }
    try {
      setRaw(await f.text());
      setErr('');
    } catch {
      setErr('读取文件失败，请直接粘贴文字。');
    }
  }

  const lineCount = raw.split(/\r?\n/).filter((x) => x.trim()).length;

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card" role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button type="button" className="icon" aria-label="关闭" onClick={onClose}>
            <X />
          </button>
        </div>
        <p className="modal-hint">{hint}</p>
        <textarea
          rows={7}
          data-bulk-textarea
          value={raw}
          onChange={(e) => {
            setRaw(e.target.value);
            setErr('');
          }}
          placeholder={placeholder}
        />
        <div className="modal-meta">
          <button type="button" className="btn-ghost" onClick={() => fileRef.current?.click()}>
            <FileUp size={15} /> 导入 TXT / MD
          </button>
          <input ref={fileRef} type="file" accept=".txt,.md" hidden onChange={onFile} />
          <span>{lineCount} 条</span>
        </div>
        {err && <p className="modal-err">{err}</p>}
        <div className="modal-foot">
          <button type="button" className="btn-soft" onClick={onClose}>
            取消
          </button>
          <button
            type="button"
            className="btn-primary"
            disabled={lineCount === 0}
            onClick={() => {
              onSave(raw);
              onClose();
            }}
          >
            保存
          </button>
        </div>
      </div>
    </div>
  );
}

function SimTriggerBar({ hint, sim, onSimNoise, onSimImpact }) {
  return (
    <div className="sim-bar">
      <span className="sim-bar-label">{hint}</span>
      <div className="sim-strip">
        <button type="button" className="sim-btn noise" data-sim-noise onClick={onSimNoise}>
          {sim.noiseLabel}
        </button>
        <button type="button" className="sim-btn impact" data-sim-impact onClick={onSimImpact}>
          {sim.impactLabel}
        </button>
      </div>
    </div>
  );
}

function InvestingAnnouncementsView({ data, onUpdate, sim, simHint, onSimNoise, onSimImpact }) {
  return (
    <>
      <div className="ext-head">
        <h2>巨潮公告 · 星澜智造（300XXX）</h2>
        <SimTriggerBar hint={simHint} sim={sim} onSimNoise={onSimNoise} onSimImpact={onSimImpact} />
      </div>

      <div className="ext-feed">
        {data.items.map((item, idx) => (
          <article key={item.id} className={`ext-card ${item.impactType === 'capacity_delay' ? 'hot-card' : ''}`}>
            <div className="ext-card-head">
              <button
                type="button"
                className={`ext-badge ${item.official ? 'official' : 'rumor'}`}
                title="点击切换正式公告和未证实的消息"
                onClick={() =>
                  onUpdate({
                    ...data,
                    items: data.items.map((row, i) =>
                      i === idx
                        ? {
                            ...row,
                            official: !row.official,
                            source: !row.official ? '官方公告' : '市场传闻（未证实）',
                            impactType:
                              row.impactType === 'rumor_capacity' && !row.official
                                ? 'capacity_delay'
                                : row.impactType,
                          }
                        : row,
                    ),
                  })
                }
              >
                {item.official ? <CheckCircle2 size={11} /> : <ShieldAlert size={11} />}
                {item.source}
              </button>
              <time>{item.time}</time>
            </div>
            <h4>{item.title}</h4>
            <p>{item.text}</p>
          </article>
        ))}
      </div>
    </>
  );
}

function InvestingSupplyView({ data, onUpdate, sim, simHint, onSimNoise, onSimImpact }) {
  const [editing, setEditing] = useState(false);

  return (
    <>
      <div className="ext-head">
        <div className="ext-head-title">
          <h2>供应链调研纪要</h2>
          <button type="button" className="btn-ghost" onClick={() => setEditing(true)}>
            <SquarePen size={13} /> 编辑正文
          </button>
        </div>
        <SimTriggerBar hint={simHint} sim={sim} onSimNoise={onSimNoise} onSimImpact={onSimImpact} />
      </div>

      <div className="gdocs-sheet">
        <div className="gdocs-sheet-meta">
          <span>文档大纲 · 渠道访谈与报价跟踪</span>
          <span>共 {data.notes.length} 条记录</span>
        </div>
        <div className="ext-feed">
          {data.notes.map((n, idx) => (
            <article key={n.id} className={`ext-card ${n.verified && n.topic !== 'neutral' ? 'hot-card' : ''}`}>
              <div className="ext-card-head">
                <b>{n.author}</b>
                <button
                  type="button"
                  className={`toggle-pill ${n.verified ? 'verified' : 'unverified'}`}
                  onClick={() =>
                    onUpdate({
                      ...data,
                      notes: data.notes.map((item, i) => (i === idx ? { ...item, verified: !item.verified } : item)),
                    })
                  }
                >
                  {n.verified ? '已核实' : '单源未核实'}
                </button>
              </div>
              <p>{n.text}</p>
            </article>
          ))}
        </div>
      </div>

      {editing && (
        <BulkEditModal
          title="编辑 Google Docs 供应链调研"
          hint="每行一条「来源：内容」，包含「确认」等关键词会自动标为已核实。"
          placeholder="一级供应商：Q3 确认降价 3.5%，毛利率承压。"
          initialRaw={formatSupplyLines(data.notes)}
          onSave={(raw) => onUpdate({ ...data, notes: parseSupplyLines(raw) })}
          onClose={() => setEditing(false)}
        />
      )}
    </>
  );
}

function InvestingFolderView({ data, sim, simHint, onSimNoise, onSimImpact }) {
  return (
    <>
      <div className="ext-head">
        <h2>星澜智造_研究资料</h2>
        <SimTriggerBar hint={simHint} sim={sim} onSimNoise={onSimNoise} onSimImpact={onSimImpact} />
      </div>

      <div className="finder-table-head">
        <span>本地文件</span>
        <span>文件属性</span>
      </div>

      <div className="ext-feed finder-list">
        {data.files.map((f) => {
          const isHot = f.impactType === 'margin_cut';
          const isNew = String(f.id).startsWith('imp-') || String(f.id).startsWith('noise-');
          return (
            <article key={f.id} className={`ext-card finder-row ${isHot ? 'hot-card' : ''}`}>
              <div className="ext-card-head">
                <div className="ext-person">
                  <span className={`file-badge ${isHot ? 'decay' : ''}`}>
                    <FileSpreadsheet size={13} />
                  </span>
                  <div className="finder-file-meta">
                    <b>{f.fileName}</b>
                    <small>
                      {f.time} · {f.size}
                      {isNew && <em className="new-file-tag">新文件</em>}
                    </small>
                  </div>
                </div>
                <span className={`toggle-pill ${isHot ? 'verified' : 'unverified'}`}>
                  {isHot ? '关键下修' : '常规归档'}
                </span>
              </div>
              <p>{f.text}</p>
            </article>
          );
        })}
      </div>
    </>
  );
}

function ResearchLabLogView({ data, onUpdate, sim, simHint, onSimNoise, onSimImpact }) {
  const [editing, setEditing] = useState(false);
  const signalLabels = { positive: '常温正常', decay: '60°C 衰减', minor: '例行备注' };

  return (
    <>
      <div className="ext-head">
        <div className="ext-head-title">
          <h2>固态电池_循环测试</h2>
          <button type="button" className="btn-ghost" onClick={() => setEditing(true)}>
            <SquarePen size={13} /> 编辑 / 导入
          </button>
        </div>
        <SimTriggerBar hint={simHint} sim={sim} onSimNoise={onSimNoise} onSimImpact={onSimImpact} />
      </div>

      <div className="finder-table-head">
        <span>数据文件（.csv）</span>
        <span>检测归类</span>
      </div>

      <div className="ext-feed finder-list">
        {data.entries.map((entry, idx) => {
          const isDecay = entry.signal === 'decay' || entry.signal === 'fatigue';
          const isNew = String(entry.id).startsWith('imp-') || String(entry.id).startsWith('noise-');
          return (
            <article key={entry.id} className={`ext-card finder-row ${isDecay ? 'fatigue-card' : ''}`}>
              <div className="ext-card-head">
                <div className="ext-person">
                  <span className={`file-badge ${isDecay ? 'decay' : ''}`}>
                    <FileSpreadsheet size={13} />
                  </span>
                  <div className="finder-file-meta">
                    <b>{entry.fileName || `${entry.participant}_cycle_data.csv`}</b>
                    <small>
                      批次 {entry.participant} · {entry.week} · {entry.size || '128 KB'}
                      {isNew && <em className="new-file-tag">新入库</em>}
                    </small>
                  </div>
                </div>
                <label className={`signal-select ${isDecay ? 'fatigue' : entry.signal}`}>
                  <select
                    aria-label={`${entry.participant} 归类`}
                    value={isDecay ? 'decay' : entry.signal}
                    onChange={(e) =>
                      onUpdate({
                        ...data,
                        entries: data.entries.map((row, i) => (i === idx ? { ...row, signal: e.target.value } : row)),
                      })
                    }
                  >
                    <option value="decay">60°C 衰减</option>
                    <option value="positive">常温正常</option>
                    <option value="minor">例行备注</option>
                  </select>
                  {signalLabels[isDecay ? 'decay' : entry.signal]}
                  <ChevronDown size={11} />
                </label>
              </div>
              <p>{entry.text}</p>
            </article>
          );
        })}
      </div>

      {editing && (
        <BulkEditModal
          title="编辑 / 导入测试数据文件夹"
          hint="每行填写「电芯批次：测试结果」。同一批次重复测试只计 1 批，默认满 3 批独立电芯 60°C 衰减时提醒。"
          placeholder="B07：60°C 高温循环 480 次容量跌破 76%，界面阻抗升高。"
          initialRaw={formatLabLines(data.entries)}
          onSave={(raw) => onUpdate({ ...data, entries: parseLabLines(raw) })}
          onClose={() => setEditing(false)}
        />
      )}
    </>
  );
}

function ResearchArxivView({ data, onUpdate, sim, simHint, onSimNoise, onSimImpact }) {
  return (
    <>
      <div className="ext-head">
        <h2>arXiv · Materials Science 新发表</h2>
        <SimTriggerBar hint={simHint} sim={sim} onSimNoise={onSimNoise} onSimImpact={onSimImpact} />
      </div>

      <div className="ext-feed">
        {data.papers.map((paper, idx) => (
          <article key={paper.id} className={`ext-card ${paper.empirical && paper.challengesGap ? 'hot-card' : ''}`}>
            <div className="ext-card-head">
              <span className="week-tag">{paper.venue}</span>
              <button
                type="button"
                className={`toggle-pill ${paper.empirical ? 'verified' : 'unverified'}`}
                onClick={() =>
                  onUpdate({
                    ...data,
                    papers: data.papers.map((p, i) => (i === idx ? { ...p, empirical: !p.empirical } : p)),
                  })
                }
              >
                {paper.empirical ? '附公开实测数据' : '未公开实验数据'}
              </button>
            </div>
            <h4>{paper.title}</h4>
            <p>{paper.summary}</p>
          </article>
        ))}
      </div>
    </>
  );
}

function ResearchObsidianView({ data, onUpdate, sim, simHint, onSimNoise, onSimImpact }) {
  return (
    <>
      <div className="ext-head">
        <h2># 固态电池 · 组会记录.md</h2>
        <SimTriggerBar hint={simHint} sim={sim} onSimNoise={onSimNoise} onSimImpact={onSimImpact} />
      </div>

      <div className="obsidian-sheet">
        <div className="gdocs-sheet-meta">
          <span>#NatureEnergy #LLZO #高温测试</span>
          <span>双向链接：2 篇关联笔记</span>
        </div>
        <div className="ext-feed">
          {data.items.map((item, idx) => {
            const isHot = item.impactType === 'temp_reversal';
            return (
              <article key={item.id} className={`ext-card ${isHot ? 'hot-card' : ''}`}>
                <div className="ext-card-head">
                  <b>{item.author}</b>
                  <button
                    type="button"
                    className={`toggle-pill ${item.verified ? 'verified' : 'unverified'}`}
                    onClick={() =>
                      onUpdate({
                        ...data,
                        items: data.items.map((n, i) => (i === idx ? { ...n, verified: !n.verified } : n)),
                      })
                    }
                  >
                    {item.verified ? '组内已确认' : '口头待验证'}
                  </button>
                </div>
                <h4>{item.title}</h4>
                <p>{item.text}</p>
              </article>
            );
          })}
        </div>
      </div>
    </>
  );
}

export function ExternalWindow({
  style,
  orbColor = 'blue',
  orbTheme = 'winter',
  scenario,
  activeTab,
  onSelectTab,
  external,
  onUpdateExternal,
  onSimNoise,
  onSimImpact,
  connectedTab,
  edgeState = 'none',
  evaluationHeadline = '',
  stale,
  working,
  dragging,
  hot,
  dropProps,
  onReadOnce,
  onToggleLive,
  onRemoveSource,
  onOpenReview,
  onOpenBoundaries,
  detached,
  onToggleWindow,
  landingRef,
}) {
  const anchorRef = useRef(null);
  const tabMeta = scenario.tabs.find((t) => t.id === activeTab) || scenario.tabs[0];
  const scopeNoun =
    tabMeta.appType === 'finder'
      ? '这个文件夹'
      : tabMeta.appType === 'docs'
        ? '这篇协作文档'
        : tabMeta.appType === 'obsidian'
          ? '这篇本地笔记'
          : '这个网页';

  useLayoutEffect(() => {
    const ball = anchorRef.current?.querySelector('.orb');
    if (!ball || !working || !landingRef.current) return;
    const pt = landingRef.current;
    landingRef.current = null;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !ball.animate) return;
    const box = ball.getBoundingClientRect();
    const dx = pt.x - box.x - box.width / 2;
    const dy = pt.y - box.y - box.height / 2;
    ball.animate(
      [
        { transform: `translate(${dx}px,${dy}px) scale(2)` },
        { transform: `translate(${dx * 0.55}px,${dy * 0.65 - 24}px) scale(1.55)`, offset: 0.45 },
        { transform: 'translate(0,0) scale(.86)', offset: 0.86 },
        { transform: 'scale(1)' },
      ],
      { duration: 480, easing: 'cubic-bezier(.28,.4,.26,1)' },
    );
  }, [working, landingRef]);

  return (
    <section
      {...dropProps}
      style={style}
      data-work-window
      data-edge-state={edgeState}
      className={`ext-window edge-${edgeState} ${working ? 'ext-scanning' : ''} ${hot ? 'ext-hot' : ''} ${dragging ? 'ext-active' : ''} ${detached ? 'ext-detached' : ''}`}
    >
      {working && <div className="ext-scan-beam" aria-hidden="true" />}
      {/* External Desktop App Switcher Bar (3 real apps) */}
      <div className="ext-tabs">
        <WindowLights />
        {scenario.tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            data-source={tab.id}
            aria-pressed={tab.id === activeTab}
            onClick={() => onSelectTab(tab.id)}
          >
            <AppIcon appType={tab.appType} size={12.5} />
            <span className="tab-app-name">{tab.appName}</span>
            <span>{tab.label}</span>
          </button>
        ))}
        <button
          type="button"
          className="icon ext-pop"
          data-popout
          title={detached ? '合并窗口' : '弹出独立外部窗口'}
          aria-label={detached ? '合并窗口' : '弹出独立外部窗口'}
          onClick={onToggleWindow}
        >
          {detached ? <Columns2 size={15} /> : <ArrowUpRight size={15} />}
        </button>
      </div>

      {/* Authentic External App Location Bar */}
      <div className={`ext-address-bar app-${tabMeta.appType}`}>
        {tabMeta.appType === 'browser' && (
          <div className="addr-pill">
            <Lock size={11} />
            <span>{tabMeta.address}</span>
          </div>
        )}
        {tabMeta.appType === 'docs' && (
          <div className="addr-docs">
            <FileText size={13} className="app-ic docs" />
            <span className="addr-text">{tabMeta.address}</span>
            <span className="doc-collabs" aria-hidden="true">
              <i>L</i>
              <i>W</i>
            </span>
          </div>
        )}
        {tabMeta.appType === 'obsidian' && (
          <div className="addr-obsidian">
            <BookOpen size={13} className="app-ic obsidian" />
            <span className="addr-text">{tabMeta.address}</span>
          </div>
        )}
        {tabMeta.appType === 'finder' && (
          <div className="addr-finder">
            <FolderOpen size={13} className="app-ic finder" />
            <span className="addr-text">{tabMeta.address}</span>
          </div>
        )}
        <span className="ext-app-badge">{tabMeta.badgeText}</span>
      </div>

      <div className="ext-body" key={`${scenario.id}-${activeTab}`}>
        {scenario.id === 'investing' && activeTab === 'announcements' && (
          <InvestingAnnouncementsView
            data={external.announcements}
            onUpdate={(next) => onUpdateExternal('announcements', next)}
            sim={scenario.simulations.announcements}
            simHint={tabMeta.simHint}
            onSimNoise={() => onSimNoise('announcements')}
            onSimImpact={() => onSimImpact('announcements')}
          />
        )}
        {scenario.id === 'investing' && activeTab === 'supplychain' && (
          <InvestingSupplyView
            data={external.supplychain}
            onUpdate={(next) => onUpdateExternal('supplychain', next)}
            sim={scenario.simulations.supplychain}
            simHint={tabMeta.simHint}
            onSimNoise={() => onSimNoise('supplychain')}
            onSimImpact={() => onSimImpact('supplychain')}
          />
        )}
        {scenario.id === 'investing' && activeTab === 'folder' && (
          <InvestingFolderView
            data={external.folder}
            sim={scenario.simulations.folder}
            simHint={tabMeta.simHint}
            onSimNoise={() => onSimNoise('folder')}
            onSimImpact={() => onSimImpact('folder')}
          />
        )}
        {scenario.id === 'research' && activeTab === 'lablog' && (
          <ResearchLabLogView
            data={external.lablog}
            onUpdate={(next) => onUpdateExternal('lablog', next)}
            sim={scenario.simulations.lablog}
            simHint={tabMeta.simHint}
            onSimNoise={() => onSimNoise('lablog')}
            onSimImpact={() => onSimImpact('lablog')}
          />
        )}
        {scenario.id === 'research' && activeTab === 'arxiv' && (
          <ResearchArxivView
            data={external.arxiv}
            onUpdate={(next) => onUpdateExternal('arxiv', next)}
            sim={scenario.simulations.arxiv}
            simHint={tabMeta.simHint}
            onSimNoise={() => onSimNoise('arxiv')}
            onSimImpact={() => onSimImpact('arxiv')}
          />
        )}
        {scenario.id === 'research' && activeTab === 'notes' && (
          <ResearchObsidianView
            data={external.notes}
            onUpdate={(next) => onUpdateExternal('notes', next)}
            sim={scenario.simulations.notes}
            simHint={tabMeta.simHint}
            onSimNoise={() => onSimNoise('notes')}
            onSimImpact={() => onSimImpact('notes')}
          />
        )}
      </div>

      {/* Perched Canvas-Edge Companion Orb: plain-language everyday status */}
      {connectedTab && (
        <div
          ref={anchorRef}
          data-ext-edge-orb
          className={`ext-edge-companion state-${edgeState}`}
        >
          {edgeState === 'urgent' ? (
            <button
              type="button"
              className="edge-pill urgent"
              data-ext-open-review
              onClick={onOpenReview}
              title={evaluationHeadline || '点击在左侧 Kimi 窗内核对修改'}
            >
              <Orb size={32} state="urgent" color={orbColor} theme={orbTheme} trackCursor={false} />
              <div className="edge-pill-copy">
                <b>发现关键变化</b>
                <small>
                  <ArrowLeft size={11} /> 去左侧 Kimi 核对
                </small>
              </div>
            </button>
          ) : (
            <button
              type="button"
              className={`edge-pill ${edgeState}`}
              onClick={onOpenBoundaries}
              title="点击调整帮看偏好与权限"
            >
              <Orb
                size={28}
                state={working ? 'working' : edgeState === 'updated' ? 'updated' : connectedTab.live ? 'working' : 'idle'}
                color={orbColor}
                theme={orbTheme}
                trackCursor={false}
              />
              <span className="edge-pill-text">
                {working
                  ? '正在核对原稿…'
                  : edgeState === 'updated'
                    ? '有新内容，暂不影响原稿'
                    : connectedTab.live
                      ? `Kimi 正在帮看${scopeNoun}`
                      : '已读一次，暂停自动看'}
              </span>
            </button>
          )}
        </div>
      )}

      <div className={`ext-connect ${connectedTab ? 'linked' : ''}`}>
        {working ? (
          <>
            <Sparkles size={14} className="ext-scan-ic" />
            <span>Kimi 正在读取「{tabMeta.appName} · {tabMeta.fullLabel || tabMeta.label}」并同步进备忘…</span>
          </>
        ) : connectedTab ? (
          <>
            <LockKeyhole size={14} />
            <span className="ext-status-text">
              {stale ? '有新内容待同步' : `仅允许看${scopeNoun}`}
            </span>
            {stale && (
              <button type="button" className="btn-inline" onClick={() => onReadOnce(activeTab)}>
                重新同步
              </button>
            )}
            <button
              type="button"
              role="switch"
              data-live-toggle
              aria-checked={connectedTab.live}
              className="live-switch"
              onClick={() => onToggleLive(activeTab)}
            >
              <span>自动盯新变化</span>
              <span className="switch" />
            </button>
            <button
              type="button"
              className="icon"
              title="停止查看此外部资料"
              aria-label="移除此来源"
              data-remove-source
              onClick={() => onRemoveSource(activeTab)}
            >
              <X size={14} />
            </button>
          </>
        ) : (
          <>
            <LockKeyhole size={14} />
            <span>外部应用 · 尚未交给 Kimi</span>
            <span className="flex" />
            <button
              type="button"
              className="btn-inline"
              data-connect-once
              onClick={() => onReadOnce(activeTab)}
            >
              <Plus size={14} /> 让 Kimi 帮看{scopeNoun}
            </button>
          </>
        )}
      </div>

      {dragging && (
        <div className="ext-drop-overlay">
          <div className="ext-drop-card">
            <span className={`drop-ring ${hot ? 'hot' : ''}`} />
            <b>{hot ? `松开，让 Kimi 帮看${scopeNoun}` : '拖到这里，把这一页交给 Kimi'}</b>
            <small>只看{scopeNoun}，不会访问其他网页或文件夹</small>
          </div>
        </div>
      )}
    </section>
  );
}
