const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000"
).replace(/\/$/, "");

export async function checkHealth() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3500);
  try {
    const response = await fetch(`${API_BASE_URL}/health`, {
      signal: controller.signal,
    });
    if (!response.ok) return false;
    const data = await response.json();
    return data?.status === "ok";
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

export async function getModels() {
  try {
    const response = await fetch(`${API_BASE_URL}/models`);
    if (!response.ok) return { models: [], default: "" };
    const data = await response.json();
    return {
      models: Array.isArray(data?.models) ? data.models : [],
      default: typeof data?.default === "string" ? data.default : "",
    };
  } catch {
    return { models: [], default: "" };
  }
}

export async function analyzeResume(resumeFile, jobDescription) {
  const formData = new FormData();
  formData.append("resume", resumeFile);
  formData.append("job_description", jobDescription);

  let response;
  try {
    response = await fetch(`${API_BASE_URL}/analyze`, {
      method: "POST",
      body: formData,
    });
  } catch {
    throw new Error(
      `Could not reach the analysis server at ${API_BASE_URL}. Ensure the FastAPI backend is running.`
    );
  }

  if (!response.ok) {
    let detail = `Request failed (HTTP ${response.status}).`;
    try {
      const data = await response.json();
      if (typeof data?.detail === "string") {
        detail = data.detail;
      } else if (Array.isArray(data?.detail)) {
        detail = data.detail.map((d) => d.msg).join("; ");
      }
    } catch {
      detail = `Request failed (HTTP ${response.status}).`;
    }
    throw new Error(detail);
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error("The server returned an unexpected (non-JSON) response.");
  }

  if (
    !data ||
    typeof data.match_score !== "number" ||
    typeof data.skills !== "object" ||
    data.skills === null
  ) {
    throw new Error("The server returned an unexpected response shape.");
  }
  return data;
}

export async function getSuggestions(
  analysis,
  jobDescription,
  model = "",
  refresh = false
) {
  const payload = {
    resume_text: analysis.resume_text || "",
    job_description: jobDescription,
    match_score: analysis.match_score,
    matched_skills: analysis.skills?.matched ?? [],
    missing_skills: analysis.skills?.missing ?? [],
  };
  if (model) payload.model = model;
  if (refresh) payload.refresh = true;

  const startedAt = performance.now();
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/suggest`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error("Could not reach the server for AI suggestions.");
  }
  const latencyMs = Math.round(performance.now() - startedAt);

  if (!response.ok) {
    let detail = `AI suggestions failed (HTTP ${response.status}).`;
    try {
      const data = await response.json();
      if (typeof data?.detail === "string") detail = data.detail;
    } catch {
      detail = `AI suggestions failed (HTTP ${response.status}).`;
    }
    throw new Error(detail);
  }

  const data = await response.json();
  const suggestions = data.suggestions ?? {};
  return {
    ...suggestions,
    latencyMs,
    requestedModel: model || "",
  };
}

export async function sendChatMessage(
  messages,
  analysis,
  jobDescription,
  model = ""
) {
  const payload = {
    messages,
    resume_text: analysis.resume_text || "",
    job_description: jobDescription,
    match_score: analysis.match_score,
    matched_skills: analysis.skills?.matched ?? [],
    missing_skills: analysis.skills?.missing ?? [],
  };
  if (model) payload.model = model;

  const startedAt = performance.now();
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error("Could not reach the chat server.");
  }
  const latencyMs = Math.round(performance.now() - startedAt);

  if (!response.ok) {
    let detail = `Chat failed (HTTP ${response.status}).`;
    try {
      const data = await response.json();
      if (typeof data?.detail === "string") detail = data.detail;
    } catch {
      detail = `Chat failed (HTTP ${response.status}).`;
    }
    throw new Error(detail);
  }

  const data = await response.json();
  return {
    reply: data.reply ?? "",
    model: data.model ?? "",
    latencyMs,
    requestedModel: model || "",
  };
}

export { API_BASE_URL };
