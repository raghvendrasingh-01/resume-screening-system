export default function SkillList({
  skills,
  onAskMissingSkill,
}) {
  const matched = skills?.matched ?? [];
  const missing = skills?.missing ?? [];
  const quickWins = skills?.quick_wins ?? [];
  const required = skills?.required ?? [];

  return (
    <section className="dossier-section" aria-labelledby="skill-matrix-heading">
      <div className="dossier-section__head">
        <h2 id="skill-matrix-heading" className="dossier-section__title">
          Interactive Skill Gap Matrix
        </h2>
        <span className="dossier-section__meta mono tnum">
          {matched.length} MATCHED / {required.length} REQUIRED
        </span>
      </div>

      <div className="skill-matrix">
        <div className="skill-col">
          <div className="skill-col__header">
            <span className="skill-col__title">Matched Skills</span>
            <span className="skill-col__count skill-col__count--matched tnum">
              {matched.length}
            </span>
          </div>
          {matched.length === 0 ? (
            <p className="skill-col__empty">
              No required skills matched yet.
            </p>
          ) : (
            <ul className="skill-chips">
              {matched.map((skill) => (
                <li key={skill} className="skill-chip skill-chip--matched">
                  <span className="skill-chip__mark" aria-hidden="true">
                    ✓
                  </span>
                  <span>{skill}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="skill-col">
          <div className="skill-col__header">
            <span className="skill-col__title">Missing Skills</span>
            <span className="skill-col__count skill-col__count--missing tnum">
              {missing.length}
            </span>
          </div>
          {missing.length === 0 ? (
            <p className="skill-col__empty">
              Zero missing skills detected against this JD.
            </p>
          ) : (
            <>
              <ul className="skill-chips">
                {missing.map((skill) => (
                  <li key={skill}>
                    <button
                      type="button"
                      className="skill-chip skill-chip--missing skill-chip--interactive"
                      onClick={() => onAskMissingSkill?.(skill)}
                      title={`Ask Resume Coach how to address ${skill}`}
                    >
                      <span className="skill-chip__mark" aria-hidden="true">
                        ×
                      </span>
                      <span>{skill}</span>
                      <span className="skill-chip__coach" aria-hidden="true">
                        Ask →
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <p className="skill-col__hint">
                Click any missing skill to pre-fill a targeted question in Resume Coach Chat.
              </p>
            </>
          )}
        </div>
      </div>

      {quickWins.length > 0 && (
        <div className="quick-wins-strip">
          <span className="eyebrow">Priority Gaps (JD Frequency)</span>
          <div className="quick-wins-strip__list">
            {quickWins.map((skill, idx) => (
              <button
                key={skill}
                type="button"
                className="quick-win-chip"
                onClick={() => onAskMissingSkill?.(skill)}
              >
                <span className="quick-win-chip__rank tnum">#{idx + 1}</span>
                <span>{skill}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
