import { computeKeywordAlignment } from "../report";

function toneFor(value) {
  if (value >= 75) return "strong";
  if (value >= 50) return "competitive";
  return "tailoring";
}

function Metric({ index, label, hint, value }) {
  const pct = Math.max(0, Math.min(100, Number(value) || 0));
  const tone = toneFor(pct);

  return (
    <article className={`metric metric--${tone}`}>
      <div className="metric__top">
        <span className="metric__index mono">{String(index).padStart(2, "0")}</span>
        <h3 className="metric__label">{label}</h3>
      </div>

      <div className="metric__value">
        <span className="tnum">{pct.toFixed(1)}</span>
        <small>%</small>
      </div>

      <div className="metric__track" aria-hidden="true">
        <span style={{ width: `${pct}%` }} />
      </div>

      <p className="metric__hint">{hint}</p>
    </article>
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
    <section className="panel breakdown" aria-labelledby="breakdown-heading">
      <header className="panel__head">
        <span className="mono">Precision breakdown</span>
        <span className="mono">4-metric index</span>
      </header>

      <div className="breakdown__intro">
        <h2 id="breakdown-heading" className="breakdown__title">
          What the score is made of.
        </h2>
        <p>
          A composite read of meaning, evidence, and language. No single metric
          carries the verdict.
        </p>
      </div>

      <div className="breakdown__grid">
        <Metric
          index={1}
          label="Semantic similarity"
          hint="Full-document vector cosine against the JD"
          value={semantic}
        />
        <Metric
          index={2}
          label="Skill coverage"
          hint="Matched vs. required skills in the skill bank"
          value={coverage}
        />
        <Metric
          index={3}
          label="Keyword alignment"
          hint="Section & technical term density"
          value={alignment}
        />
        <Metric
          index={4}
          label="Overall score"
          hint="Composite ATS readiness"
          value={overall}
        />
      </div>

      {sections.length > 0 && (
        <div className="breakdown__sections">
          <div className="breakdown__sections-head">
            <span className="eyebrow">Section similarity</span>
            <span className="mono">SECTION / SCORE</span>
          </div>
          <div className="section-chips">
            {sections.map((s) => {
              const score = Math.max(0, Math.min(100, Number(s.score) || 0));
              return (
                <div key={s.section} className="section-chip">
                  <span className="section-chip__name">{s.section}</span>
                  <span className="section-chip__track" aria-hidden="true">
                    <i style={{ width: `${score}%` }} />
                  </span>
                  <span className="section-chip__value mono tnum">
                    {score.toFixed(1)}%
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
