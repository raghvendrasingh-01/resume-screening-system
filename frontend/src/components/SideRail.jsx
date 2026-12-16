import { useEffect, useState } from "react";

const NAV_ITEMS = [
  { id: "overview", number: "00", label: "Overview" },
  { id: "screening-room", number: "01", label: "Screening room" },
  { id: "method", number: "02", label: "Method" },
];

function StatusLabel({ apiOnline }) {
  if (apiOnline === true) return "API online";
  if (apiOnline === false) return "API offline";
  return "Checking API";
}

export default function SideRail({
  theme,
  onThemeChange,
  apiOnline,
  refreshBackendStatus,
  activeSection,
}) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let frame = 0;

    const measure = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0);
    };

    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(measure);
    };

    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  const statusTone =
    apiOnline === true ? "online" : apiOnline === false ? "offline" : "checking";

  return (
    <aside className="rail no-print" aria-label="Primary">
      <div className="rail__inner">
        <div className="rail__top">
          <a className="rail__brand" href="#overview" aria-label="Shortlist — overview">
            <span className="brand-mark" aria-hidden="true">
              <i />
              <b />
            </span>
            <span className="rail__brand-text">
              <strong>Shortlist</strong>
              <em>Résumé intelligence</em>
            </span>
          </a>
          <p className="rail__edition mono">VOL. 01 / ATS FORENSICS</p>
        </div>

        <nav className="rail__nav" aria-label="Sections">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                className={`rail__nav-link${isActive ? " is-active" : ""}`}
                aria-current={isActive ? "location" : undefined}
              >
                <span className="rail__nav-number mono">{item.number}</span>
                <span className="rail__nav-label">{item.label}</span>
                <span className="rail__nav-tick" aria-hidden="true" />
              </a>
            );
          })}
        </nav>

        <div className="rail__bottom">
          <button
            type="button"
            className={`rail__status rail__status--${statusTone}`}
            onClick={refreshBackendStatus}
            title="Click to re-check the backend API"
          >
            <span className={`dot ${apiOnline === true ? "dot--live" : apiOnline === false ? "dot--offline" : ""}`} />
            <span className="mono">
              <StatusLabel apiOnline={apiOnline} />
            </span>
          </button>

          <div className="rail__theme" role="group" aria-label="Colour theme">
            <button
              type="button"
              className={theme === "light" ? "is-active" : ""}
              onClick={(event) => onThemeChange("light", event)}
              aria-pressed={theme === "light"}
            >
              Paper
            </button>
            <button
              type="button"
              className={theme === "dark" ? "is-active" : ""}
              onClick={(event) => onThemeChange("dark", event)}
              aria-pressed={theme === "dark"}
            >
              Night
            </button>
          </div>

          <a
            className="rail__portfolio"
            href="https://raghvendrasingh-01.github.io/"
            target="_blank"
            rel="noreferrer"
          >
            <span>Portfolio</span>
            <span aria-hidden="true">↗</span>
          </a>

          <p className="rail__credit mono">
            BUILT BY R. SINGH
            <br />
            <span>MMXXVI</span>
          </p>
        </div>
      </div>

      <div className="rail__spine" aria-hidden="true">
        <span style={{ transform: `scaleY(${progress})` }} />
      </div>
    </aside>
  );
}
