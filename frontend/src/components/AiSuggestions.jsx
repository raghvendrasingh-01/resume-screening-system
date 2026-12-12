import { useState } from "react";
import ModelSelector from "./ModelSelector";

function parseDiffImprovement(raw) {
  const text = String(raw || "").trim();
  const arrowMatch = text.match(
    /^(?:Original\s*:\s*)?([\s\S]+?)\s*(?:->|→)\s*(?:Improved\s*:\s*)?([\s\S]+)$/i
  );
  if (arrowMatch) {
    return {
      isDiff: true,
      original: arrowMatch[1].replace(/^["']|["']$/g, "").trim(),
      improved: arrowMatch[2].replace(/^["']|["']$/g, "").trim(),
    };
  }
  return {
    isDiff: false,
    original: "",
    improved: text,
  };
}

function formatLatency(ms) {
  if (!Number.isFinite(ms) || ms <= 0) return "";
  return `${(ms / 1000).toFixed(1)}s`;
}

function ModelTelemetry({ requestedModel, modelUsed, latencyMs, models }) {
  if (!modelUsed) return null;
  const findName = (id) => models.find((m) => m.id === id)?.name || modelUsed;
  const didFailover =
    Boolean(requestedModel) &&
    Boolean(modelUsed) &&
    requestedModel !== modelUsed;
  const latency = formatLatency(latencyMs);

  return (
    <div className="telemetry-bar">
      <span className="telemetry-pill">
        <span className="telemetry-pill__label">MODEL</span>
        <span className="telemetry-pill__value mono" title={modelUsed}>
          {findName(modelUsed)}
        </span>
        <span className="telemetry-pill__id mono">{modelUsed}</span>
      </span>
      {latency && (
        <span className="telemetry-pill telemetry-pill--latency">
          <span className="telemetry-pill__label">LATENCY</span>
          <span className="telemetry-pill__value mono tnum">{latency}</span>
        </span>
      )}
      {didFailover && (
        <span className="telemetry-pill telemetry-pill--failover">
          Failover → <span className="mono">{modelUsed}</span>
        </span>
      )}
    </div>
  );
}

function BulletRewriteCard({ item, copyKey, copiedKey, onCopy }) {
  const parsed = parseDiffImprovement(item);
  const isCopied = copiedKey === copyKey;

  return (
    <div className="diff-card">
      <div className="diff-card__header">
        <span className="diff-card__tag mono">
          {parsed.isDiff ? "ORIGINAL → IMPROVED" : "REWRITE SUGGESTION"}
        </span>
        <button
          type="button"
          className={`copy-btn${isCopied ? " copy-btn--copied" : ""}`}
          onClick={() => onCopy(copyKey, parsed.improved)}
        >
          {isCopied ? "Copied ✓" : "Copy"}
        </button>
      </div>
      {parsed.isDiff && (
        <div className="diff-card__row diff-card__row--original">
          <span className="diff-card__prefix mono">-</span>
          <span>{parsed.original}</span>
        </div>
      )}
      <div className="diff-card__row diff-card__row--improved">
        <span className="diff-card__prefix mono">+</span>
        <span>{parsed.improved}</span>
      </div>
    </div>
  );
}

function SuggestionBody({
  suggestions,
  models,
  keyPrefix,
  copiedKey,
  onCopy,
}) {
  if (!suggestions) return null;

  return (
    <div className="ai-body">
      <ModelTelemetry
        requestedModel={suggestions.requestedModel}
        modelUsed={suggestions.model}
        latencyMs={suggestions.latencyMs}
        models={models}
      />

      {suggestions.fit_summary && (
        <blockquote className="ai-summary">{suggestions.fit_summary}</blockquote>
      )}

      {suggestions.strengths?.length > 0 && (
        <div className="ai-block">
          <h3 className="ai-block__title">Strengths</h3>
          <ul className="ai-bullet-list">
            {suggestions.strengths.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      )}

      {suggestions.gap_advice?.length > 0 && (
        <div className="ai-block">
          <h3 className="ai-block__title">Closing the Gaps</h3>
          <ul className="ai-gap-list">
            {suggestions.gap_advice.map((g, idx) => (
              <li key={idx} className="ai-gap-item">
                {g.skill && (
                  <span className="ai-gap-item__skill">{g.skill}</span>
                )}
                <span className="ai-gap-item__advice">{g.how_to_address}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {suggestions.resume_improvements?.length > 0 && (
        <div className="ai-block">
          <h3 className="ai-block__title">Bullet Rewrites</h3>
          <div className="diff-stack">
            {suggestions.resume_improvements.map((item, idx) => (
              <BulletRewriteCard
                key={idx}
                item={item}
                copyKey={`${keyPrefix}-${idx}`}
                copiedKey={copiedKey}
                onCopy={onCopy}
              />
            ))}
          </div>
        </div>
      )}

      {suggestions.next_steps?.length > 0 && (
        <div className="ai-block">
          <h3 className="ai-block__title">Recommended Next Steps</h3>
          <ol className="ai-step-list">
            {suggestions.next_steps.map((step, idx) => (
              <li key={idx}>{step}</li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}

export default function AiSuggestions({
  loading,
  error,
  suggestions,
  onRegenerate,
  models,
  selectedModel,
  compareMode,
  onToggleCompareMode,
  modelA,
  onSelectModelA,
  modelB,
  onSelectModelB,
  compareLoading,
  compareResults,
  onRunCompare,
}) {
  const [copiedKey, setCopiedKey] = useState("");

  const handleCopy = async (key, text) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
      }
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(""), 1800);
    } catch {
      setCopiedKey("");
    }
  };

  return (
    <div className="intel-panel">
      <div className="intel-panel__header">
        <div>
          <h3 className="intel-panel__title">
            {compareMode ? "Side-by-Side Model Comparison" : "AI Career Guidance"}
          </h3>
          <p className="intel-panel__subtitle">
            {compareMode
              ? "Run two models in parallel via Promise.allSettled to compare strengths, gaps, and bullet rewrites."
              : "Tailored strengths, gap remediation, and ATS bullet rewrites."}
          </p>
        </div>

        <div className="intel-panel__controls">
          {!compareMode && selectedModel && (
            <button
              type="button"
              className="btn btn--outline btn--sm"
              onClick={onRegenerate}
              disabled={loading}
            >
              {loading ? "Running…" : "Regenerate"}
            </button>
          )}
          <button
            type="button"
            role="switch"
            aria-checked={compareMode}
            className={`compare-toggle${
              compareMode ? " compare-toggle--active" : ""
            }`}
            onClick={() => onToggleCompareMode(!compareMode)}
          >
            <span className="compare-toggle__dot" aria-hidden="true" />
            Compare 2 Models
          </button>
        </div>
      </div>

      {!compareMode && (
        <>
          {loading && (
            <div className="panel-loading">
              <span className="spinner-inline" aria-hidden="true" />
              <span>Generating structured ATS guidance…</span>
            </div>
          )}

          {!loading && error && <p className="alert alert--warn">{error}</p>}

          {!loading && !error && suggestions && (
            <SuggestionBody
              suggestions={suggestions}
              models={models}
              keyPrefix="single"
              copiedKey={copiedKey}
              onCopy={handleCopy}
            />
          )}
        </>
      )}

      {compareMode && (
        <div className="compare-workspace">
          <div className="compare-toolbar">
            <div className="compare-picker">
              <span className="eyebrow">Model A</span>
              <ModelSelector
                models={models}
                selectedId={modelA}
                onSelect={onSelectModelA}
                disabled={compareLoading}
                ariaLabel="Select Model A"
              />
            </div>
            <div className="compare-picker">
              <span className="eyebrow">Model B</span>
              <ModelSelector
                models={models}
                selectedId={modelB}
                onSelect={onSelectModelB}
                disabled={compareLoading}
                ariaLabel="Select Model B"
              />
            </div>
            <button
              type="button"
              className="btn btn--primary compare-run-btn"
              onClick={onRunCompare}
              disabled={compareLoading || !modelA || !modelB}
            >
              {compareLoading ? "Comparing…" : "Run Comparison"}
            </button>
          </div>

          {compareLoading && (
            <div className="panel-loading">
              <span className="spinner-inline" aria-hidden="true" />
              <span>Running Model A and Model B in parallel…</span>
            </div>
          )}

          {!compareLoading && !compareResults && (
            <div className="compare-empty">
              Select two models above and click <strong>Run Comparison</strong> to evaluate strengths, gap advice, and bullet rewrites side-by-side.
            </div>
          )}

          {!compareLoading && compareResults && (
            <div className="compare-grid">
              {[
                { label: "Model A", entry: compareResults.a, prefix: "cmp-a" },
                { label: "Model B", entry: compareResults.b, prefix: "cmp-b" },
              ].map(({ label, entry, prefix }) => (
                <div key={prefix} className="compare-col">
                  <div className="compare-col__head">
                    <span className="eyebrow">{label}</span>
                  </div>
                  {entry.status === "rejected" ? (
                    <p className="alert alert--warn">
                      {entry.reason || "Model failed to respond."}
                    </p>
                  ) : (
                    <SuggestionBody
                      suggestions={entry.value}
                      models={models}
                      keyPrefix={prefix}
                      copiedKey={copiedKey}
                      onCopy={handleCopy}
                    />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
