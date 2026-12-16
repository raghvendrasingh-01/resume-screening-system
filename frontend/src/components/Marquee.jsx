const ITEMS = [
  "Semantic match",
  "Skill-gap matrix",
  "Multi-model read",
  "Grounded coach",
  "ATS readiness",
  "No keyword theatre",
];

export default function Marquee() {
  const track = [...ITEMS, ...ITEMS, ...ITEMS, ...ITEMS];

  return (
    <div className="marquee" aria-hidden="true">
      <div className="marquee__track">
        {track.map((item, index) => (
          <span className="marquee__item" key={`${item}-${index}`}>
            <span className="marquee__mark">◆</span>
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}
