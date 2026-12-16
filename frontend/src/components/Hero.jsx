import { useState } from "react";
import SplitText from "./reactbits/SplitText";
import CountUp from "./reactbits/CountUp";
import DotGrid from "./reactbits/DotGrid";
import GlareHover from "./reactbits/GlareHover";
import Magnet from "./reactbits/Magnet";

const SPECIMEN_SCORE = 82;
const RING_RADIUS = 52;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function SpecimenCard({ onDemo, loading }) {
  const [scanKey, setScanKey] = useState(0);

  const rescan = () => setScanKey((value) => value + 1);

  return (
    <GlareHover
      className="specimen-glare"
      width="100%"
      height="auto"
      background="var(--panel-ink)"
      borderRadius="0"
      borderColor="var(--line-strong)"
      glareColor="#f1ede1"
      glareOpacity={0.16}
      glareAngle={-35}
      glareSize={48}
      softness={0.8}
      variant="sheen"
      rimGlint
      mode="hover"
      transitionDuration={720}
    >
      <div className="specimen">
        <div className="specimen__grid" aria-hidden="true">
          <DotGrid
            dotSize={2}
            gap={19}
            baseColor="#2b3328"
            activeColor="#ddf247"
            proximity={150}
            strength={1}
            glow={0.35}
            opacity={0.82}
            fade={0.55}
            swell={0.7}
            stretch={0.45}
          />
        </div>

        <header className="specimen__head">
          <span className="mono">FIG. 01 / SPECIMEN</span>
          <span className="specimen__live mono">
            <span className="dot dot--live" />
            Live preview
          </span>
        </header>

        <div className="specimen__stage">
          <div className="specimen__sheet-wrap">
            <div className="specimen__sheet-back" aria-hidden="true" />
            <article className="specimen__sheet" aria-label="Sample candidate résumé">
              <div className="sheet__top">
                <span className="sheet__tag mono">Candidate / 001</span>
                <span className="sheet__tag mono">PDF</span>
              </div>
              <h3 className="sheet__name">Alex Rivera</h3>
              <p className="sheet__role mono">Senior software engineer</p>
              <div className="sheet__rule" />
              <p className="sheet__summary">
                Full-stack and Python engineer with five years building web
                applications and ML-backed APIs.
              </p>

              <div className="sheet__section">
                <span className="sheet__label mono">Experience</span>
                <p>
                  Led <mark>React</mark> and <mark>TypeScript</mark> frontend
                  architecture at Meridian Labs, cutting page-load latency by
                  38%.
                </p>
                <p>
                  Built async REST APIs with <mark>Python</mark>,{" "}
                  <mark>FastAPI</mark>, SQLAlchemy and <mark>PostgreSQL</mark>{" "}
                  handling 12M requests daily.
                </p>
              </div>

              <div className="sheet__section">
                <span className="sheet__label mono">Signal / extracted</span>
                <div className="sheet__tokens">
                  <span className="sheet-token">Python</span>
                  <span className="sheet-token">React</span>
                  <span className="sheet-token">FastAPI</span>
                  <span className="sheet-token">AWS</span>
                  <span className="sheet-token">Docker</span>
                  <span className="sheet-token sheet-token--missing">
                    Kubernetes
                  </span>
                </div>
              </div>

              <div className="sheet__foot">
                <span className="mono">ATS / 2026</span>
                <span className="sheet__barcode" aria-hidden="true" />
              </div>

              <div className="sheet__scan" key={scanKey} aria-hidden="true" />
            </article>
          </div>

          <aside className="specimen__readout" aria-label="Sample score readout">
            <span className="mono specimen__readout-label">Match score</span>

            <div className="specimen__ring">
              <svg viewBox="0 0 120 120" aria-hidden="true">
                <circle
                  cx="60"
                  cy="60"
                  r={RING_RADIUS}
                  className="specimen__ring-track"
                />
                <circle
                  cx="60"
                  cy="60"
                  r={RING_RADIUS}
                  className="specimen__ring-fill"
                  style={{
                    strokeDasharray: RING_CIRCUMFERENCE,
                    "--ring-start": `${RING_CIRCUMFERENCE}`,
                    "--ring-target": `${
                      RING_CIRCUMFERENCE * (1 - SPECIMEN_SCORE / 100)
                    }`,
                  }}
                />
              </svg>
              <div className="specimen__ring-label">
                <span className="specimen__score">
                  <CountUp
                    to={SPECIMEN_SCORE}
                    duration={1.6}
                    delay={0.25}
                    className="specimen__score-number"
                  />
                </span>
                <span className="mono">/ 100</span>
              </div>
            </div>

            <span className="specimen__tier mono">Strong fit</span>

            <dl className="specimen__metrics">
              <div>
                <dt className="mono">Semantic</dt>
                <dd>
                  <CountUp to={84.2} decimals={1} duration={1.5} delay={0.35} />%
                </dd>
                <span className="specimen__metric-bar">
                  <i style={{ width: "84.2%" }} />
                </span>
              </div>
              <div>
                <dt className="mono">Coverage</dt>
                <dd>
                  <CountUp to={91.7} decimals={1} duration={1.5} delay={0.45} />%
                </dd>
                <span className="specimen__metric-bar">
                  <i style={{ width: "91.7%" }} />
                </span>
              </div>
            </dl>

            <button type="button" className="specimen__rescan mono" onClick={rescan}>
              <span aria-hidden="true">↻</span> Rescan
            </button>
          </aside>
        </div>

        <footer className="specimen__foot">
          <span className="mono">Sample dossier / not a live result</span>
          <button
            type="button"
            className="specimen__cta mono"
            onClick={onDemo}
            disabled={loading}
          >
            Run this specimen <span aria-hidden="true">→</span>
          </button>
        </footer>
      </div>
    </GlareHover>
  );
}

export default function Hero({ onDemo, loading }) {
  return (
    <section id="overview" className="hero">
      <div className="hero__grid container">
        <div className="hero__copy">
          <div className="hero__kicker">
            <span className="mono">Résumé intelligence bureau</span>
            <span className="hero__kicker-rule" aria-hidden="true" />
            <span className="mono">Est. 2026</span>
          </div>

          <h1 className="hero__title">
            <span className="hero__title-line">
              <SplitText
                text="Your résumé,"
                tag="span"
                className="hero__title-text"
                splitType="words"
                effect="rise"
                delay={55}
                duration={1.05}
                textAlign="left"
                trigger="view"
                staggerFrom="first"
              />
            </span>
            <span className="hero__title-line hero__title-line--signal">
              <SplitText
                text="x-rayed."
                tag="span"
                className="hero__title-text hero__title-text--signal"
                splitType="chars"
                effect="rise"
                delay={80}
                duration={1.05}
                textAlign="left"
                trigger="view"
                staggerFrom="first"
              />
            </span>
          </h1>

          <p className="hero__sub">
            A semantic autopsy of your résumé against the job you actually want.
            One honest score, every missing skill, and a coach that reads the
            fine print.
          </p>

          <div className="hero__actions">
            <Magnet
              padding={70}
              magnetStrength={1.6}
              maxOffset={8}
              wrapperClassName="hero__magnet"
              innerClassName="hero__magnet-inner"
            >
              <a href="#screening-room" className="btn btn--primary btn--hero">
                Screen my résumé
                <span className="btn__arrow" aria-hidden="true">
                  →
                </span>
              </a>
            </Magnet>

            <button
              type="button"
              className="btn btn--ghost btn--hero"
              onClick={onDemo}
              disabled={loading}
            >
              <span className="btn__tag">PDF</span>
              Load sample dossier
            </button>
          </div>

          <dl className="hero__stats">
            <div>
              <dt className="mono">Score</dt>
              <dd>0—100</dd>
              <span>ATS match index</span>
            </div>
            <div>
              <dt className="mono">Models</dt>
              <dd>2-up</dd>
              <span>Side-by-side read</span>
            </div>
            <div>
              <dt className="mono">Context</dt>
              <dd>RAG</dd>
              <span>Grounded coaching</span>
            </div>
          </dl>
        </div>

        <div className="hero__specimen">
          <div className="hero__specimen-caption mono" aria-hidden="true">
            <span>FIG. 01</span>
            <span>Semantic autopsy</span>
          </div>
          <SpecimenCard onDemo={onDemo} loading={loading} />
        </div>
      </div>

      <div className="hero__foot container">
        <span className="mono">Scroll to begin</span>
        <span className="hero__foot-line" aria-hidden="true" />
        <span className="mono">MiniLM-L6-v2 / cosine similarity</span>
        <a href="#screening-room" className="hero__foot-arrow mono" aria-label="Scroll to screening room">
          ↓
        </a>
      </div>
    </section>
  );
}
