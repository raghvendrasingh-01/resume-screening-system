export default function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer id="colophon" className="colophon">
      <div className="container">
        <div className="colophon__top">
          <div className="colophon__brand">
            <span className="brand-mark" aria-hidden="true">
              <i />
              <b />
            </span>
            <div>
              <strong>Shortlist</strong>
              <span className="mono">Résumé intelligence / vol. 01</span>
            </div>
          </div>

          <p className="colophon__note">
            An instrument for the moment before you hit send. Built to make the
            gap between what you have done and what a role asks for legible.
          </p>

          <div className="colophon__links">
            <a
              href="https://raghvendrasingh-01.github.io/"
              target="_blank"
              rel="noreferrer"
            >
              Portfolio <span aria-hidden="true">↗</span>
            </a>
            <a href="#overview">
              Back to top <span aria-hidden="true">↑</span>
            </a>
          </div>
        </div>

        <div className="colophon__meta">
          <span className="mono">
            © {year} Raghvendra Singh / All rights reserved
          </span>
          <span className="mono">
            Files are processed per request and not stored.
          </span>
          <span className="mono">Made with React, FastAPI, and attention.</span>
        </div>

        <div className="colophon__wordmark" aria-hidden="true">
          Shortlist
        </div>
      </div>
    </footer>
  );
}
