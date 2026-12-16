export default function SkillList({ skills, onAskMissingSkill }) {
  const matched = skills?.matched ?? [];
  const missing = skills?.missing ?? [];
  const quickWins = skills?.quick_wins ?? [];
  const required = skills?.required ?? [];

  return (
    <section className="panel skills" aria-labelledby="skill-matrix-heading">
      <header className="panel__head">
        <span className="mono">Skill gap matrix</span>
        <span className="mono tnum">
          {matched.length} matched / {required.length} required
        </span>
      </header>

      <div className="skills__intro">
        <h2 id="skill-matrix-heading" className="skills__title">
          The evidence, arranged.
        </h2>
        <p>
          Skills are detected with a curated bank of aliases and token-aware
          regexes — not a bag of keywords. Click any gap to brief the coach.
        </p>
      </div>

      <div className="skills__grid">
        <div className="skill-col skill-col--matched">
          <div className="skill-col__head">
            <span className="mono">
              <span className="dot dot--success" /> Matched
            </span>
            <span className="skill-col__count tnum">{matched.length}</span>
          </div>

          {matched.length === 0 ? (
            <p className="skill-col__empty">No required skills matched yet.</p>
          ) : (
            <ul className="skill-list">
              {matched.map((skill) => (
                <li key={skill} className="skill-tag skill-tag--matched">
                  <span className="skill-tag__mark" aria-hidden="true">
                    +
                  </span>
                  <span>{skill}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="skill-col skill-col--missing">
          <div className="skill-col__head">
            <span className="mono">
              <span className="dot dot--signal" /> Missing
            </span>
            <span className="skill-col__count tnum">{missing.length}</span>
          </div>

          {missing.length === 0 ? (
            <p className="skill-col__empty">
              Zero missing skills detected against this JD.
            </p>
          ) : (
            <>
              <ul className="skill-list">
                {missing.map((skill) => (
                  <li key={skill}>
                    <button
                      type="button"
                      className="skill-tag skill-tag--missing skill-tag--interactive"
                      onClick={() => onAskMissingSkill?.(skill)}
                      title={`Ask the coach how to address ${skill}`}
                    >
                      <span className="skill-tag__mark" aria-hidden="true">
                        ×
                      </span>
                      <span>{skill}</span>
                      <span className="skill-tag__ask mono" aria-hidden="true">
                        Ask →
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <p className="skill-col__hint mono">
                Click a missing skill to pre-fill a targeted question.
              </p>
            </>
          )}
        </div>
      </div>

      {quickWins.length > 0 && (
        <div className="quick-wins">
          <div className="quick-wins__head">
            <span className="mono">Priority gaps</span>
            <span className="mono">Ranked by JD frequency</span>
          </div>
          <ol className="quick-wins__list">
            {quickWins.map((skill, idx) => (
              <li key={skill}>
                <button
                  type="button"
                  className="quick-win"
                  onClick={() => onAskMissingSkill?.(skill)}
                >
                  <span className="quick-win__rank mono">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <span>{skill}</span>
                  <span className="quick-win__arrow" aria-hidden="true">
                    ↗
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}
