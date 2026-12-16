import { useState } from "react";
import ModelSelector from "./ModelSelector";
import DecryptedText from "./reactbits/DecryptedText";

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
    <div className="telemetry">
      <span className="telemetry__item">
        <span className="mono">Model</span>
        <b>{findName(modelUsed)}</b>
        <code className="mono">{modelUsed}</code>
      </span>
      {latency && (
        <span className="telemetry__item">
          <span className="mono">Latency</span>
          <b className="tnum">{latency}</b>
        </span>
      )}
      {didFailover && (
        <span className="telemetry__item telemetry__item--alert">
          <span className="mono">Failover</span>
          <b className="mono">{modelUsed}</b>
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
        <span className="mono">
          {parsed.isDiff ? "Original → improved" : "Rewrite suggestion"}
        </span>
        <button
          type="button"
          className={`copy-btn${isCopied ? " is-copied" : ""}`}
          onClick={() => onCopy(copyKey, parsed.improved)}
        >
          {isCopied ? "Copied ✓" : "Copy"}
        </button>
      </div>
      {parsed.isDiff && (
        <div className="diff-row diff-row--original">
          <span className="diff-row__prefix mono">−</span>
          <span>{parsed.original}</span>
        </div>
      )}
      <div className="diff-row diff-row--improved">
        <span className="diff-row__prefix mono">+</span>
        <span>{parsed.improved}</span>
      </div>
    </div>
  );
}

function SuggestionBody({ suggestions, models, keyPrefix, copiedKey, onCopy }) {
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
        <blockquote className="ai-pullquote">
          <span className="ai-pullquote__mark mono" aria-hidden="true">
            “
          </span>
          {suggestions.fit_summary}
        </blockquote>
      )}

      {suggestions.strengths?.length > 0 && (
        <section className="ai-block">
          <header className="ai-block__head">
            <span className="mono">01</span>
            <h4>Strengths</h4>
          </header>
          <ul className="ai-list ai-list--plus">
            {suggestions.strengths.map((item, idx) => (
              <li key={idx}>
                <span aria-hidden="true">+</span>
                {item}
              </li>
            ))}
          </ul>
        </section>
      )}

      {suggestions.gap_advice?.length > 0 && (
        <section className="ai-block">
          <header className="ai-block__head">
            <span className="mono">02</span>
            <h4>Closing the gaps</h4>
          </header>
          <ul className="gap-list">
            {suggestions.gap_advice.map((g, idx) => (
              <li key={idx} className="gap-item">
                {g.skill && (
                  <span className="gap-item__skill mono">{g.skill}</span>
                )}
                <p>{g.how_to_address}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {suggestions.resume_improvements?.length > 0 && (
        <section className="ai-block">
          <header className="ai-block__head">
            <span className="mono">03</span>
            <h4>Bullet rewrites</h4>
          </header>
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
        </section>
      )}

      {suggestions.next_steps?.length > 0 && (
        <section className="ai-block">
          <header className="ai-block__head">
            <span className="mono">04</span>
            <h4>Recommended next steps</h4>
          </header>
          <ol className="ai-steps">
            {suggestions.next_steps.map((step, idx) => (
              <li key={idx}>
                <span className="mono">{String(idx + 1).padStart(2, "0")}</span>
                <p>{step}</p>
              </li>
            ))}
          </ol>
        </section>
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
      <header className="ai-head">
        <div className="ai-head__copy">
          <p className="eyebrow">
            {compareMode ? "Parallel read" : "AI career guidance"}
          </p>
          <h3 className="ai-head__title">
            {compareMode ? "Two models. One role." : "Read the fine print."}
          </h3>
          <p className="ai-head__sub">
            {compareMode
              ? "Run two models in parallel and compare strengths, gap advice, and bullet rewrites side by side."
              : "Tailored strengths, gap remediation, and ATS bullet rewrites — grounded in your résumé and the target role."}
          </p>
        </div>

        <div className="ai-head__controls">
          {!compareMode && selectedModel && (
            <button
              type="button"
              className="text-btn"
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
            className={`compare-switch${compareMode ? " is-active" : ""}`}
            onClick={() => onToggleCompareMode(!compareMode)}
          >
            <span className="compare-switch__track" aria-hidden="true">
              <i />
            </span>
            Compare 2 models
          </button>
        </div>
      </header>

      {!compareMode && (
        <>
          {loading && (
            <div className="panel-loading">
              <span className="spinner" aria-hidden="true" />
              <span className="mono">
                <DecryptedText
                  text="Generating structured ATS guidance"
                  animateOn="view"
                  speed={32}
                  maxIterations={10}
                  className="panel-loading__text"
                  encryptedClassName="panel-loading__char"
                />
              </span>
            </div>
          )}

          {!loading && error && <p className="alert alert--error">{error}</p>}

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
        <div className="compare">
          <div className="compare__toolbar">
            <div className="compare__picker">
              <span className="mono">Model A</span>
              <ModelSelector
                models={models}
                selectedId={modelA}
                onSelect={onSelectModelA}
                disabled={compareLoading}
                ariaLabel="Select Model A"
              />
            </div>
            <div className="compare__picker">
              <span className="mono">Model B</span>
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
              className="btn btn--primary compare__run"
              onClick={onRunCompare}
              disabled={compareLoading || !modelA || !modelB}
            >
              {compareLoading ? "Comparing…" : "Run comparison"}
              <span className="btn__arrow" aria-hidden="true">
                →
              </span>
            </button>
          </div>

          {compareLoading && (
            <div className="panel-loading">
              <span className="spinner" aria-hidden="true" />
              <span className="mono">Running Model A and Model B in parallel…</span>
            </div>
          )}

          {!compareLoading && !compareResults && (
            <div className="compare__empty">
              <span className="mono">No comparison yet</span>
              <p>
                Select two models above and run the comparison to evaluate
                strengths, gap advice, and bullet rewrites side by side.
              </p>
            </div>
          )}

          {!compareLoading && compareResults && (
            <div className="compare__grid">
              {[
                { label: "Model A", entry: compareResults.a, prefix: "cmp-a" },
                { label: "Model B", entry: compareResults.b, prefix: "cmp-b" },
              ].map(({ label, entry, prefix }) => (
                <div key={prefix} className="compare__col">
                  <div className="compare__col-head">
                    <span className="mono">{label}</span>
                  </div>
                  {entry.status === "rejected" ? (
                    <p className="alert alert--error">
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
