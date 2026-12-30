import React from 'react';
import { Sparkles, Check } from 'lucide-react';

export function PersonalRulesBar({ rules, onToggleRule }) {
  return (
    <div className="rules-inline">
      <span className="rules-label">
        <Sparkles size={13} />
        什么算重要
      </span>
      <div className="rules-chips">
        {rules.map((r) => (
          <button
            key={r.id}
            type="button"
            role="switch"
            aria-checked={r.enabled}
            data-rule-toggle={r.id}
            className={`rule-chip ${r.enabled ? 'on' : 'off'}`}
            title={`${r.title}（点击切换）`}
            onClick={() => onToggleRule(r.id)}
          >
            <span className="rule-check">{r.enabled ? <Check size={10} /> : null}</span>
            <span>{r.short}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
