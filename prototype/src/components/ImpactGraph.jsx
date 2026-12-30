import React from 'react';
import { Check, Radio, Sparkles, FileText, GitBranch } from 'lucide-react';

/**
 * Interactive Local Glowing Impact Graph:
 * External Change Source (glowing) -> Triggered Rule -> Impacted Formal Docs & Sibling Task (toggleable)
 */
export function ImpactGraph({ evaluation, selectedIds, onToggleImpact }) {
  if (!evaluation || !evaluation.impacts || evaluation.impacts.length === 0) return null;
  const impacts = evaluation.impacts;
  const targetsY = impacts.length === 3 ? [28, 86, 144] : impacts.length === 2 ? [44, 128] : [86];

  return (
    <div className="impact-graph-card" data-impact-graph>
      <div className="ig-header">
        <span>受影响的内容一览</span>
        <small>点选右侧卡片，决定这次更新哪几处</small>
      </div>
      <div className={`ig-stage ${impacts.length === 3 ? 'three-targets' : ''}`}>
        <svg className="ig-wires" viewBox="0 0 420 172" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="igGlow" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.95" />
              <stop offset="100%" stopColor="var(--bar)" stopOpacity="0.85" />
            </linearGradient>
          </defs>
          {/* Left node (source) to Center node (rule) */}
          <path d="M 118 86 C 140 86, 142 86, 162 86" className="ig-line active" stroke="url(#igGlow)" />
          {/* Center node to each target node */}
          {impacts.map((imp, idx) => {
            const ty = targetsY[idx] ?? 86;
            const on = Boolean(selectedIds[imp.id]);
            const isSibling = imp.kind === 'sibling_task';
            return (
              <path
                key={imp.id}
                d={`M 262 86 C 282 86, 284 ${ty}, 304 ${ty}`}
                className={`ig-line ${on ? (isSibling ? 'active sibling-wire' : 'active') : 'muted'}`}
              />
            );
          })}
        </svg>

        <div className="ig-col ig-source">
          <div className="ig-node glowing">
            <span className="ig-tag">
              <Radio size={11} /> 新发现来源
            </span>
            <b>{evaluation.sourceNode.title}</b>
            <small>{evaluation.sourceNode.detail}</small>
          </div>
        </div>

        <div className="ig-col ig-rule">
          <div className="ig-node rule">
            <span className="ig-tag">
              <Sparkles size={11} /> 触发条件
            </span>
            <b>{evaluation.triggeredRule.title}</b>
            <small>{evaluation.triggeredRule.quote}</small>
          </div>
        </div>

        <div className="ig-col ig-targets">
          {impacts.map((imp) => {
            const on = Boolean(selectedIds[imp.id]);
            const isSibling = imp.kind === 'sibling_task';
            return (
              <button
                key={imp.id}
                type="button"
                aria-pressed={on}
                data-graph-node={imp.id}
                className={`ig-node target ${isSibling ? 'sibling' : ''} ${on ? 'selected' : 'excluded'}`}
                onClick={() => onToggleImpact(imp.id)}
              >
                <span className="ig-target-top">
                  {isSibling ? <GitBranch size={11} /> : <FileText size={11} />}
                  <span>{isSibling ? (on ? '联动任务' : '暂不同步') : on ? '正式文档' : '暂不改动'}</span>
                  <span className={`ig-check ${on ? 'on' : ''}`}>{on ? <Check size={10} /> : null}</span>
                </span>
                <b>{imp.docTitle}</b>
                <small>{imp.section}</small>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
