import React, { useState } from 'react';
import {
  Check,
  Radio,
  FileText,
  GitBranch,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  MessageSquarePlus,
  X,
  Crosshair,
} from 'lucide-react';

const NOTE_PRESETS = ['会前先标红提醒', '等正式确认后再改', '同步给团队复核'];

/**
 * Unified Causal Decision Chain:
 * Compact 1-row cause header -> vertically connected actionable impact cards
 * showing immediate Before -> After delta, inline editable draft, and per-item annotation.
 */
export function ImpactGraph({
  evaluation,
  selectedIds,
  onToggleImpact,
  draftEdits,
  onEditDraft,
  annotations = {},
  onChangeAnnotation,
  onSpotlightSource,
  compact = false,
}) {
  const impacts = evaluation?.impacts || [];
  const [expandedId, setExpandedId] = useState(() => (!compact && impacts[0] ? impacts[0].id : null));
  const [annotatingId, setAnnotatingId] = useState(null);

  if (!evaluation || impacts.length === 0) return null;

  const selectedCount = impacts.filter((imp) => selectedIds[imp.id]).length;

  return (
    <div className={`decision-chain ${compact ? 'is-compact' : ''}`} data-impact-graph>
      {/* Slim 1-Row Causal Header */}
      <div className="dc-cause-bar">
        <span className="dc-cause-src">
          <Radio size={11} />
          <b>{evaluation.sourceNode.title}</b>
          <em>{evaluation.sourceNode.detail}</em>
        </span>
        <ArrowRight size={11} className="dc-arrow" />
        <span className="dc-cause-rule">{evaluation.triggeredRule.title}</span>
        {onSpotlightSource && evaluation.impactTabIds?.[0] && (
          <button
            type="button"
            className="dc-tool-btn"
            data-spotlight-btn
            title="在右侧外部窗口高亮定位对应原文"
            onClick={() => onSpotlightSource(evaluation.impactTabIds[0])}
          >
            <Crosshair size={11} />
            <span>溯源原文</span>
          </button>
        )}
        <span className="dc-cause-count">
          已选 {selectedCount}/{impacts.length}
        </span>
      </div>

      {/* Vertically Connected Actionable Impact Cards */}
      <div className="dc-rail">
        {impacts.map((imp) => {
          const on = Boolean(selectedIds[imp.id]);
          const isSibling = imp.kind === 'sibling_task';
          const isExpanded = !compact && expandedId === imp.id;
          const isAnnotating = annotatingId === imp.id;
          const noteVal = annotations[imp.id] || '';
          const canEdit = Boolean(draftEdits && onEditDraft);
          const canAnnotate = Boolean(onChangeAnnotation);

          return (
            <div
              key={imp.id}
              className={`dc-item ${on ? 'selected' : 'excluded'} ${isSibling ? 'is-sibling' : ''}`}
            >
              <span className={`dc-spine-dot ${on ? 'on' : ''}`} aria-hidden="true" />

              <div className="dc-card">
                <div className="dc-card-top">
                  <button
                    type="button"
                    aria-pressed={on}
                    data-graph-node={imp.id}
                    className="dc-check-btn"
                    onClick={() => onToggleImpact(imp.id)}
                  >
                    <span className={`dc-box ${on ? 'on' : ''}`}>{on ? <Check size={10} /> : null}</span>
                    <span className="dc-title-wrap">
                      {isSibling ? <GitBranch size={13} /> : <FileText size={13} />}
                      <b>{imp.docTitle}</b>
                      {isSibling ? (
                        <em className="dc-badge linked">关联任务</em>
                      ) : (
                        <em className="dc-badge">{imp.section}</em>
                      )}
                    </span>
                  </button>

                  <div className="dc-card-tools">
                    {onSpotlightSource && imp.sourceTabId && (
                      <button
                        type="button"
                        className="dc-tool-btn"
                        title="定位右侧对应外部原文"
                        onClick={() => onSpotlightSource(imp.sourceTabId)}
                      >
                        <Crosshair size={11} />
                        <span>溯源</span>
                      </button>
                    )}
                    {canAnnotate && (
                      <button
                        type="button"
                        className={`dc-tool-btn ${noteVal || isAnnotating ? 'active' : ''}`}
                        data-annotate-btn={imp.id}
                        onClick={() => setAnnotatingId(isAnnotating ? null : imp.id)}
                      >
                        <MessageSquarePlus size={12} />
                        <span>{noteVal ? '已批注' : '批注'}</span>
                      </button>
                    )}
                    {canEdit && on && (
                      <button
                        type="button"
                        className={`dc-tool-btn ${isExpanded ? 'active' : ''}`}
                        onClick={() => setExpandedId(isExpanded ? null : imp.id)}
                      >
                        <span>{isExpanded ? '收起' : '改稿'}</span>
                        {isExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                      </button>
                    )}
                  </div>
                </div>

                {/* Immediate 1-Line Delta Preview: decide in 3 seconds without scrolling! */}
                {imp.deltaBefore && imp.deltaAfter && (
                  <div className="dc-delta-line">
                    <s>{imp.deltaBefore}</s>
                    <ArrowRight size={11} className="dc-delta-arrow" />
                    <strong>{imp.deltaAfter}</strong>
                  </div>
                )}

                {/* Sibling Context Handoff Preview: makes cross-session context routing explicit */}
                {isSibling && imp.contextHandoff && (
                  <div className="dc-handoff-line">
                    <GitBranch size={11} />
                    <span>{imp.contextHandoff}</span>
                  </div>
                )}

                {/* Saved Annotation Chip */}
                {noteVal && !isAnnotating && (
                  <div className="dc-note-chip">
                    <span>批注：{noteVal}</span>
                    {canAnnotate && (
                      <button
                        type="button"
                        aria-label="清除批注"
                        onClick={() => onChangeAnnotation(imp.id, '')}
                      >
                        <X size={11} />
                      </button>
                    )}
                  </div>
                )}

                {/* Inline Annotation Editor */}
                {isAnnotating && canAnnotate && (
                  <div className="dc-note-editor">
                    <div className="dc-note-presets">
                      {NOTE_PRESETS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => onChangeAnnotation(imp.id, preset)}
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                    <div className="dc-note-input-row">
                      <input
                        type="text"
                        data-annotate-input={imp.id}
                        value={noteVal}
                        placeholder="写一条批注，比如“先标红提醒，会前再定”…"
                        onChange={(e) => onChangeAnnotation(imp.id, e.target.value)}
                      />
                      <button type="button" className="btn-soft-sm" onClick={() => setAnnotatingId(null)}>
                        完成
                      </button>
                    </div>
                  </div>
                )}

                {/* Inline Editable Full Diff (Expanded in-place, zero duplication) */}
                {isExpanded && canEdit && on && (
                  <div className="dc-inline-diff">
                    <div className="diff-old">
                      <span>{isSibling ? '关联任务当前内容' : '正式原稿'}</span>
                      <s>{imp.oldText}</s>
                    </div>
                    <div className="diff-new">
                      <span>{isSibling ? '建议同步更新（可直接编辑）' : '建议修改（可直接编辑）'}</span>
                      <textarea
                        rows={3}
                        aria-label={`编辑${imp.docTitle}`}
                        value={draftEdits[imp.id] ?? imp.proposedText}
                        onChange={(e) => onEditDraft(imp.id, e.target.value)}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
