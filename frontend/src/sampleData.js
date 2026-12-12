export const SAMPLE_JDS = [
  {
    id: "fullstack",
    label: "Full-Stack Engineer",
    text: [
      "Role: Senior Full-Stack Software Engineer",
      "We are hiring a Full-Stack Engineer to architect and ship customer-facing web applications and scalable backend services.",
      "Core Requirements:",
      "- 4+ years building production applications with React, TypeScript, Next.js, and modern CSS.",
      "- Strong backend experience with Python, FastAPI, or Node.js and RESTful API design.",
      "- Hands-on database modeling and query optimization in PostgreSQL and Redis.",
      "- Containerized deployment workflows using Docker, Kubernetes, CI/CD (GitHub Actions), and AWS.",
      "- Nice to have: GraphQL, Terraform, and observability tooling.",
    ].join("\n"),
  },
  {
    id: "aiml",
    label: "AI / ML Engineer",
    text: [
      "Role: Applied AI / ML Engineer",
      "Join our applied intelligence team building semantic search, retrieval-augmented generation (RAG), and LLM evaluation pipelines.",
      "Core Requirements:",
      "- Proficiency in Python, PyTorch, Hugging Face Transformers, and scikit-learn.",
      "- Production experience with LangChain or LlamaIndex, vector databases (Pinecone or Weaviate), and NLP embeddings.",
      "- Ability to wrap ML models in high-throughput FastAPI microservices with Docker and Redis caching.",
      "- Familiarity with AWS, Kubernetes, MLflow, and automated CI/CD evaluation harnesses.",
    ].join("\n"),
  },
  {
    id: "backend",
    label: "Backend FastAPI",
    text: [
      "Role: Senior Backend Engineer (Python / FastAPI)",
      "We are looking for a backend systems engineer to scale our event-driven API platform.",
      "Core Requirements:",
      "- Deep expertise in Python, FastAPI, SQLAlchemy, and asynchronous REST APIs.",
      "- Production mastery of PostgreSQL, Redis, and Apache Kafka for event streaming.",
      "- Experience deploying distributed services on AWS with Docker, Kubernetes, Terraform, and GitHub Actions.",
      "- Strong testing discipline with pytest and strict API schema validation.",
    ].join("\n"),
  },
];

const SAMPLE_RESUME_LINES = [
  "Alex Rivera - Senior Software Engineer",
  "Summary: Full-stack and Python engineer with 5 years of experience building web applications and ML-backed APIs.",
  "Experience: Led React and TypeScript frontend architecture at Meridian Labs, reducing page load latency by 38 percent.",
  "Experience: Built asynchronous REST APIs with Python, FastAPI, SQLAlchemy, and PostgreSQL handling 12M requests daily.",
  "Experience: Containerized Python microservices with Docker and automated deployments via GitHub Actions CI/CD on AWS.",
  "Projects: Built semantic document retrieval engine using PyTorch, Hugging Face embeddings, and Redis caching.",
  "Skills: Python, TypeScript, JavaScript, React, Next.js, FastAPI, PostgreSQL, Redis, Docker, AWS, GitHub Actions, CI/CD, PyTorch, Hugging Face, NLP, REST, pytest.",
  "Education: B.S. in Computer Science, University of Illinois.",
];

export function createSampleResumePdfBytes(lines = SAMPLE_RESUME_LINES) {
  let y = 740;
  const drawn = lines.map((line) => {
    const safe = line
      .replace(/\\/g, "\\\\")
      .replace(/\(/g, "\\(")
      .replace(/\)/g, "\\)");
    const cmd = `BT /F1 11 Tf 48 ${y} Td (${safe}) Tj ET`;
    y -= 24;
    return cmd;
  });

  const content = drawn.join("\n");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];

  let pdf = "%PDF-1.4\n";
  const offsets = [];
  for (let i = 0; i < objects.length; i += 1) {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
  }
  const xrefPos = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (const off of offsets) {
    pdf += `${String(off).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;

  const encoder = new TextEncoder();
  return encoder.encode(pdf);
}

export function createSampleResumeFile() {
  const bytes = createSampleResumePdfBytes();
  return new File([bytes], "alex-rivera-resume.pdf", {
    type: "application/pdf",
  });
}
