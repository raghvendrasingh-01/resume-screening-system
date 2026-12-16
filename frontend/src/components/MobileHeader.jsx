import { useEffect, useRef } from "react";

const NAV_ITEMS = [
  { id: "overview", number: "00", label: "Overview" },
  { id: "screening-room", number: "01", label: "Screening room" },
  { id: "method", number: "02", label: "Method" },
];

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path d="M5 5l14 14M19 5L5 19" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

function MenuIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path d="M3 7h18M3 12h18M3 17h18" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

function ThemeIcon({ theme }) {
  if (theme === "dark") {
    return (
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <path
          d="M12 2v2.2M12 19.8V22M2 12h2.2M19.8 12H22M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M19.1 4.9l-1.6 1.6M6.5 17.5l-1.6 1.6"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path
        d="M20 14.5A8.2 8.2 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
      />
    </svg>
  );
}

export default function MobileHeader({
  apiOnline,
  theme,
  onThemeChange,
  activeSection,
  open,
  onOpenChange,
}) {
  const closeButtonRef = useRef(null);
  const triggerRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const trigger = triggerRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const onKeyDown = (event) => {
      if (event.key === "Escape") onOpenChange(false);
    };
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      trigger?.focus();
    };
  }, [open, onOpenChange]);

  return (
    <>
      <header className="mobile-bar no-print">
        <a className="mobile-bar__brand" href="#overview" aria-label="Shortlist — overview">
          <span className="brand-mark brand-mark--small" aria-hidden="true">
            <i />
            <b />
          </span>
          <span>Shortlist</span>
        </a>

        <div className="mobile-bar__actions">
          <span
            className={`mobile-bar__status mobile-bar__status--${
              apiOnline === true ? "online" : apiOnline === false ? "offline" : "checking"
            }`}
            title={apiOnline === true ? "API online" : apiOnline === false ? "API offline" : "Checking API"}
          >
            <span className="dot" />
          </span>

          <button
            type="button"
            className="icon-btn"
            onClick={(event) => onThemeChange(theme === "light" ? "dark" : "light", event)}
            aria-label={`Switch to ${theme === "light" ? "night" : "paper"} theme`}
          >
            <ThemeIcon theme={theme} />
          </button>

          <button
            ref={triggerRef}
            type="button"
            className="icon-btn icon-btn--menu"
            onClick={() => onOpenChange(true)}
            aria-label="Open navigation"
            aria-expanded={open}
            aria-controls="mobile-menu"
          >
            <MenuIcon />
          </button>
        </div>
      </header>

      {open && (
        <div
          id="mobile-menu"
          className="mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation"
        >
          <div className="mobile-menu__top">
            <span className="mobile-menu__kicker mono">INDEX / SHORTLIST</span>
            <button
              ref={closeButtonRef}
              type="button"
              className="icon-btn"
              onClick={() => onOpenChange(false)}
              aria-label="Close navigation"
            >
              <CloseIcon />
            </button>
          </div>

          <nav className="mobile-menu__nav" aria-label="Sections">
            {NAV_ITEMS.map((item, index) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className={`mobile-menu__link${
                  activeSection === item.id ? " is-active" : ""
                }`}
                onClick={() => onOpenChange(false)}
                style={{ "--menu-i": index }}
              >
                <span className="mono">{item.number}</span>
                <span>{item.label}</span>
                <span aria-hidden="true">↘</span>
              </a>
            ))}
          </nav>

          <div className="mobile-menu__foot">
            <div className="mobile-menu__meta">
              <span className="mono">API</span>
              <span className={`mobile-menu__api mobile-menu__api--${
                apiOnline === true ? "online" : apiOnline === false ? "offline" : "checking"
              }`}>
                <span className="dot" />
                {apiOnline === true ? "Online" : apiOnline === false ? "Offline" : "Checking"}
              </span>
            </div>

            <div className="rail__theme rail__theme--mobile" role="group" aria-label="Colour theme">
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
              className="mobile-menu__portfolio"
              href="https://raghvendrasingh-01.github.io/"
              target="_blank"
              rel="noreferrer"
            >
              <span>Back to portfolio</span>
              <span aria-hidden="true">↗</span>
            </a>

            <p className="mobile-menu__credit mono">
              RÉSUMÉ INTELLIGENCE / VOL. 01 / MMXXVI
            </p>
          </div>
        </div>
      )}
    </>
  );
}
