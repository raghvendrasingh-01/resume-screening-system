export default function SectionHead({
  number,
  kicker,
  title,
  note,
  className = "",
}) {
  return (
    <header className={`section-head ${className}`.trim()}>
      <div className="section-head__index">
        <span className="mono">{number}</span>
        <span className="section-head__line" aria-hidden="true" />
      </div>

      <div className="section-head__main">
        <p className="eyebrow">{kicker}</p>
        <h2 className="section-head__title">{title}</h2>
      </div>

      {note && <p className="section-head__note mono">{note}</p>}
    </header>
  );
}
