import { useState } from "react";
import { copyMarkdownAudit, exportPrintReport, getFitTier } from "../report";

const SEGMENT_COUNT = 20;

export default function ScoreBar({
  result,
  jobDescription,
  suggestions,
}) {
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
    <header className="exec-score">
      <div className="exec-score__top">
        <div className="exec-score__identity">
          <div className="exec-score__eyebrow-row">
            <span className="eyebrow">Executive ATS Dossier</span>
            <span className={`fit-badge fit-badge--${tier.key}`}>
              {tier.label}
            </span>
          </div>
          <div
            className="exec-score__readout"
            role="progressbar"
            aria-label="Overall ATS Match Score"
            aria-valuenow={Math.round(clamped)}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <span className={`exec-score__number exec-score__number--${tier.key} tnum`}>
              {displayScore}
            </span>
            <span className="exec-score__denom tnum">/ 100</span>
          </div>
          {result?.filename && (
            <p className="exec-score__filemeta">
              Source: <span className="mono">{result.filename}</span>
              {" · "}
              <span className="tnum">{result.resume_char_count}</span> chars parsed
            </p>
          )}
        </div>

        <div className="exec-score__actions no-print">
          <button
            type="button"
            className="btn btn--outline btn--sm"
            onClick={handleCopyMarkdown}
          >
            {copied ? "Copied Audit ✓" : "Copy Markdown Audit"}
          </button>
          <button
            type="button"
            className="btn btn--outline btn--sm"
            onClick={exportPrintReport}
          >
            Export Print Report
          </button>
        </div>
      </div>

      <div className="segmented-bar" aria-hidden="true">
        {Array.from({ length: SEGMENT_COUNT }, (_, idx) => {
          const isFilled = idx < filledSegments;
          return (
            <span
              key={idx}
              className={`segmented-bar__cell${
                isFilled ? ` segmented-bar__cell--${tier.key}` : ""
              }`}
            />
          );
        })}
      </div>
    </header>
  );
}
