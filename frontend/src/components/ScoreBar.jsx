import { useState } from "react";
import { copyMarkdownAudit, exportPrintReport, getFitTier } from "../report";
import CountUp from "./reactbits/CountUp";

const SEGMENT_COUNT = 20;
const RING_RADIUS = 58;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function CopyIcon() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
      <rect x="8" y="8" width="11" height="12" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <path d="M16 8V4H5v12h3" fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function PrintIcon() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
      <path
        d="M7 8V3h10v5M7 17H4V9h16v8h-3M7 14h10v7H7z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="miter"
      />
      <path d="M16.5 11.5h1" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

export default function ScoreBar({ result, jobDescription, suggestions }) {
  const [copied, setCopied] = useState(false);

  const clamped = Math.max(0, Math.min(100, Number(result?.match_score) || 0));
  const tier = getFitTier(clamped);
  const filledSegments = Math.round((clamped / 100) * SEGMENT_COUNT);
  const displayScore = Number.isInteger(clamped)
    ? String(clamped)
    : clamped.toFixed(1);

  const handleCopyMarkdown = async () => {
    try {
      await copyMarkdownAudit(result, jobDescription, suggestions);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <header className={`score-panel score-panel--${tier.key}`}>
      <div className="score-panel__head">
        <div className="score-panel__identity">
          <span className="eyebrow eyebrow--plain">Executive ATS dossier</span>
          <span className={`fit-badge fit-badge--${tier.key}`}>{tier.label}</span>
        </div>

        <div className="score-panel__actions no-print">
          <button
            type="button"
            className="score-action"
            onClick={handleCopyMarkdown}
          >
            <CopyIcon />
            {copied ? "Copied" : "Copy audit"}
          </button>
          <button
            type="button"
            className="score-action"
            onClick={exportPrintReport}
          >
            <PrintIcon />
            Print report
          </button>
        </div>
      </div>

      <div className="score-panel__body">
        <div className="score-panel__readout">
          <span className="score-panel__label mono">Overall match</span>
          <div
            className="score-panel__number"
            role="progressbar"
            aria-label="Overall ATS match score"
            aria-valuenow={Math.round(clamped)}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <CountUp
              key={displayScore}
              to={clamped}
              from={0}
              duration={1.5}
              delay={0.1}
              decimals={Number.isInteger(clamped) ? 0 : 1}
              mode="roll"
              className="score-panel__count"
            />
            <span className="score-panel__denom">/100</span>
          </div>
          {result?.filename && (
            <p className="score-panel__file mono">
              Source / <span>{result.filename}</span> ·{" "}
              <span className="tnum">{result.resume_char_count}</span> chars parsed
            </p>
          )}
        </div>

        <div className="score-panel__gauge" aria-hidden="true">
          <svg viewBox="0 0 140 140">
            <circle
              cx="70"
              cy="70"
              r={RING_RADIUS}
              className="score-panel__ring-track"
            />
            <circle
              key={clamped}
              cx="70"
              cy="70"
              r={RING_RADIUS}
              className="score-panel__ring-fill"
              style={{
                strokeDasharray: RING_CIRCUMFERENCE,
                "--ring-start": `${RING_CIRCUMFERENCE}`,
                "--ring-target": `${
                  RING_CIRCUMFERENCE * (1 - clamped / 100)
                }`,
              }}
            />
          </svg>
          <div className="score-panel__gauge-label mono">
            <span>ATS</span>
            <span>Index</span>
          </div>
        </div>
      </div>

      <div className="score-panel__bar" aria-hidden="true">
        {Array.from({ length: SEGMENT_COUNT }, (_, idx) => (
          <span
            key={idx}
            className={`score-panel__segment${
              idx < filledSegments ? " is-filled" : ""
            }`}
          />
        ))}
      </div>

      <footer className="score-panel__foot">
        <span className="mono">Tier / {tier.key}</span>
        <span className="mono">Read / MiniLM + skill bank</span>
        <span className="mono">Confidential / candidate copy</span>
      </footer>
    </header>
  );
}
