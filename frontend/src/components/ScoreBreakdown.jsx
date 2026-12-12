import { computeKeywordAlignment } from "../report";

function toneFor(value) {
  if (value >= 75) return "strong";
  if (value >= 50) return "competitive";
  return "tailoring";
}

function MetricRow({ label, hint, value }) {
  const pct = Math.max(0, Math.min(100, Number(value) || 0));
  const tone = toneFor(pct);
  return (
    <div className="metric-row">
      <div className="metric-row__label-col">
        <span className="metric-row__label">{label}</span>
        {hint && <span className="metric-row__hint">{hint}</span>}
      </div>
      <div className="metric-row__track" aria-hidden="true">
        <div
          className={`metric-row__fill metric-row__fill--${tone}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="metric-row__value tnum">{pct.toFixed(1)}%</span>
    </div>
  );
}

export default function ScoreBreakdown({ result }) {
  const breakdown = result?.score_breakdown;
  if (!breakdown) return null;

  const semantic = Number(breakdown.semantic_similarity) || 0;
  const coverage = Number(breakdown.skills_coverage) || 0;
  const alignment = computeKeywordAlignment(result);
  const overall = Number(result?.match_score) || 0;
  const sections = Array.isArray(breakdown.sections) ? breakdown.sections : [];

  return (
    <section className="dossier-section" aria-labelledby="breakdown-heading">
      <div className="dossier-section__head">
        <h2 id="breakdown-heading" className="dossier-section__title">
          Precision Breakdown
        </h2>
        <span className="dossier-section__meta mono">4-METRIC INDEX</span>
      </div>

      <div className="metric-grid">
        <MetricRow
          label="Semantic Similarity"
          hint="Full-document vector cosine"
          value={semantic}
        />
        <MetricRow
          label="Skill Coverage"
          hint="Matched vs. required JD skills"
          value={coverage}
        />
        <MetricRow
          label="Keyword Alignment"
          hint="Section & technical term density"
          value={alignment}
        />
        <MetricRow
          label="Overall Score"
          hint="Composite ATS readiness"
          value={overall}
        />
      </div>

      {sections.length > 0 && (
        <div className="section-pills">
          <span className="eyebrow">Section Similarity</span>
          <div className="section-pills__row">
            {sections.map((s) => (
              <div key={s.section} className="section-chip">
                <span className="section-chip__name">{s.section}</span>
                <span className="section-chip__score tnum">
                  {(Number(s.score) || 0).toFixed(1)}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
