import AnimatedContent from "./reactbits/AnimatedContent";
import SectionHead from "./SectionHead";

const STEPS = [
  {
    number: "01",
    verb: "Read",
    title: "Text, not pixels.",
    body: "The résumé is parsed server-side with pdfminer and DOCX extraction. Corrupt files, empty documents, and image-only PDFs are rejected before they ever reach the model.",
    tag: "pdfminer.six / python-docx",
  },
  {
    number: "02",
    verb: "Score",
    title: "Meaning, not keywords.",
    body: "Both documents are embedded with all-MiniLM-L6-v2 and compared by cosine similarity. A curated skill bank then partitions required skills into matched and missing.",
    tag: "sentence-transformers / cosine",
  },
  {
    number: "03",
    verb: "Coach",
    title: "Advice with context.",
    body: "The score, gap matrix, résumé, and job description are handed to an OpenRouter model. The coach is grounded in retrieved excerpts — not generic career advice.",
    tag: "OpenRouter / retrieval-grounded",
  },
];

export default function Method() {
  return (
    <section id="method" className="method">
      <div className="container">
        <SectionHead
          number="02"
          kicker="The instrument"
          title="Three layers. One readout."
          note="Method / how the reading is done"
        />

        <AnimatedContent
          className="method__grid"
          distance={30}
          direction="vertical"
          duration={0.8}
          ease="power3.out"
          delay={0.1}
          trigger="mount"
          stagger={0.1}
          once
        >
          {STEPS.map((step) => (
            <article className="method-card" key={step.number}>
              <div className="method-card__top">
                <span className="method-card__number mono">{step.number}</span>
                <span className="method-card__verb mono">{step.verb}</span>
              </div>
              <h3 className="method-card__title">{step.title}</h3>
              <p className="method-card__body">{step.body}</p>
              <span className="method-card__tag mono">{step.tag}</span>
            </article>
          ))}
        </AnimatedContent>

        <div className="method__strip" aria-label="Technical specifications">
          <span className="mono">SPEC /</span>
          <span className="mono">all-MiniLM-L6-v2</span>
          <span className="mono">cosine similarity</span>
          <span className="mono">curated skill bank</span>
          <span className="mono">RAG-grounded coach</span>
          <span className="mono">PDF / DOCX</span>
        </div>
      </div>
    </section>
  );
}
