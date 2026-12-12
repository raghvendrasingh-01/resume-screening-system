export function getFitTier(score) {
  const value = Math.max(0, Math.min(100, Number(score) || 0));
  if (value >= 75) {
    return { key: "strong", label: "Strong Fit" };
  }
  if (value >= 50) {
    return { key: "competitive", label: "Competitive" };
  }
  return { key: "tailoring", label: "Needs Tailoring" };
}

export function computeKeywordAlignment(result) {
  const breakdown = result?.score_breakdown;
  if (!breakdown) return 0;
  const semantic = Number(breakdown.semantic_similarity) || 0;
  const coverage = Number(breakdown.skills_coverage) || 0;
  const sections = Array.isArray(breakdown.sections) ? breakdown.sections : [];
  const skillsSection = sections.find(
    (s) => s.section?.toLowerCase() === "skills"
  );
  if (skillsSection && typeof skillsSection.score === "number") {
    return Number(
      ((skillsSection.score * 0.55 + coverage * 0.45)).toFixed(1)
    );
  }
  if (sections.length > 0) {
    const avgSection =
      sections.reduce((sum, s) => sum + (Number(s.score) || 0), 0) /
      sections.length;
    return Number(((avgSection * 0.5 + coverage * 0.5)).toFixed(1));
  }
  return Number(((semantic * 0.35 + coverage * 0.65)).toFixed(1));
}

export function buildReport(result, jobDescription, suggestions = null) {
  const skills = result?.skills ?? {};
  return {
    generated_at: new Date().toISOString(),
    filename: result?.filename ?? null,
    match_score: result?.match_score ?? null,
    score_breakdown: result?.score_breakdown ?? null,
    skills: {
      required: skills.required ?? [],
      matched: skills.matched ?? [],
      missing: skills.missing ?? [],
      missing_ranked: skills.missing_ranked ?? [],
      quick_wins: skills.quick_wins ?? [],
    },
    suggestions: suggestions ?? null,
    job_description: jobDescription ?? "",
  };
}

export function buildMarkdownAudit(result, jobDescription, suggestions = null) {
  const score = Number(result?.match_score) || 0;
  const tier = getFitTier(score);
  const breakdown = result?.score_breakdown ?? {};
  const alignment = computeKeywordAlignment(result);
  const matched = result?.skills?.matched ?? [];
  const missing = result?.skills?.missing ?? [];
  const quickWins = result?.skills?.quick_wins ?? [];

  const lines = [
    "# DOSSIER // ATS AUDIT REPORT",
    "",
    `- **Generated:** ${new Date().toISOString()}`,
    `- **Candidate File:** ${result?.filename || "Uploaded Resume"}`,
    `- **Overall Score:** ${score.toFixed(1)} / 100 (${tier.label})`,
    "",
    "## Precision Breakdown",
    `- **Semantic Similarity:** ${(Number(breakdown.semantic_similarity) || 0).toFixed(1)}%`,
    `- **Skill Coverage:** ${(Number(breakdown.skills_coverage) || 0).toFixed(1)}%`,
    `- **Keyword Alignment:** ${alignment.toFixed(1)}%`,
    `- **Overall Score:** ${score.toFixed(1)}%`,
    "",
    "## Skill Gap Matrix",
    `- **Matched Skills (${matched.length}):** ${matched.join(", ") || "None"}`,
    `- **Missing Skills (${missing.length}):** ${missing.join(", ") || "None"}`,
  ];

  if (quickWins.length > 0) {
    lines.push(`- **Priority Quick Wins:** ${quickWins.join(", ")}`);
  }

  if (suggestions) {
    lines.push("", "## AI Career Guidance");
    if (suggestions.model) {
      lines.push(`- **Model Used:** \`${suggestions.model}\``);
    }
    if (suggestions.fit_summary) {
      lines.push("", `> ${suggestions.fit_summary}`);
    }
    if (suggestions.strengths?.length > 0) {
      lines.push("", "### Strengths");
      for (const s of suggestions.strengths) {
        lines.push(`- ${s}`);
      }
    }
    if (suggestions.gap_advice?.length > 0) {
      lines.push("", "### Closing the Gaps");
      for (const g of suggestions.gap_advice) {
        lines.push(`- **${g.skill || "Gap"}:** ${g.how_to_address}`);
      }
    }
    if (suggestions.resume_improvements?.length > 0) {
      lines.push("", "### Bullet Rewrites & Improvements");
      for (const item of suggestions.resume_improvements) {
        lines.push(`- ${item}`);
      }
    }
    if (suggestions.next_steps?.length > 0) {
      lines.push("", "### Next Steps");
      suggestions.next_steps.forEach((step, idx) => {
        lines.push(`${idx + 1}. ${step}`);
      });
    }
  }

  if (jobDescription?.trim()) {
    lines.push(
      "",
      "## Target Job Description Excerpt",
      "```text",
      jobDescription.trim().slice(0, 1200),
      "```"
    );
  }

  return lines.join("\n");
}

export async function copyMarkdownAudit(result, jobDescription, suggestions = null) {
  const markdown = buildMarkdownAudit(result, jobDescription, suggestions);
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(markdown);
    return markdown;
  }
  const textarea = document.createElement("textarea");
  textarea.value = markdown;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "absolute";
  textarea.style.left = "-9999px";
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand("copy");
  textarea.remove();
  return markdown;
}

export function exportPrintReport() {
  window.print();
}

export function downloadReport(result, jobDescription, suggestions = null) {
  const report = buildReport(result, jobDescription, suggestions);
  const blob = new Blob([JSON.stringify(report, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const stamp = new Date().toISOString().slice(0, 10);
  const base = (result?.filename || "resume")
    .replace(/\.[^.]+$/, "")
    .replace(/[^\w-]+/g, "_");

  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `resume-report-${base}-${stamp}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
