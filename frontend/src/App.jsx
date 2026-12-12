import { useCallback, useEffect, useState } from "react";
import "./App.css";
import {
  analyzeResume,
  checkHealth,
  getModels,
  getSuggestions,
  sendChatMessage,
} from "./api";
import { MODEL_STORAGE_KEY, THEME_STORAGE_KEY } from "./constants";
import { createSampleResumeFile, SAMPLE_JDS } from "./sampleData";
import FileDropzone from "./components/FileDropzone";
import ModelSelector from "./components/ModelSelector";
import ScoreBar from "./components/ScoreBar";
import ScoreBreakdown from "./components/ScoreBreakdown";
import SkillList from "./components/SkillList";
import AiSuggestions from "./components/AiSuggestions";
import ChatBox from "./components/ChatBox";

const CHAT_GREETING = {
  role: "assistant",
  content:
    "I have your resume, target job description, ATS breakdown, and skill gaps loaded. Ask about any missing skill, bullet rewrite, or interview prep.",
};

const ANALYZE_STEPS = [
  "Extracting text",
  "Scoring NLP overlap",
  "Ready",
];

function buildChatSuggestions(analysis) {
  if (!analysis) return [];
  const chips = [];
  const score = Number(analysis.match_score) || 0;
  const quickWins = analysis.skills?.quick_wins ?? [];
  const missing = analysis.skills?.missing ?? [];

  const topSkill = quickWins[0] ?? missing[0];
  if (topSkill) {
    chips.push(
      `How can I authentically highlight ${topSkill} on my resume for this role?`
    );
  }
  if (score < 50) {
    chips.push("Why is my ATS match score low, and what should I fix first?");
  } else if (score < 75) {
    chips.push("What high-leverage edits would push this resume above 75?");
  } else {
    chips.push("My score is strong — how can I sharpen my narrative for interviews?");
  }
  if (missing.length > 0) {
    chips.push("Rewrite my summary and bullets to address the missing skills.");
  } else {
    chips.push("What technical interview questions should I prepare for?");
  }
  return [...new Set(chips)].slice(0, 3);
}

function AnalyzeProgress({ activeStep }) {
  return (
    <ol className="step-progress" aria-label="Analysis progress">
      {ANALYZE_STEPS.map((label, idx) => {
        const state =
          idx < activeStep ? "done" : idx === activeStep ? "active" : "pending";
        return (
          <li
            key={label}
            className={`step-progress__item step-progress__item--${state}`}
          >
            <span className="step-progress__marker mono tnum">
              {state === "done" ? "✓" : `0${idx + 1}`}
            </span>
            <span className="step-progress__label">{label}</span>
          </li>
        );
      })}
    </ol>
  );
}

export default function App() {
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return saved === "dark" ? "dark" : "light";
  });

  const [apiOnline, setApiOnline] = useState(null);
  const [availableModels, setAvailableModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState(
    () => localStorage.getItem(MODEL_STORAGE_KEY) || ""
  );

  const [file, setFile] = useState(null);
  const [fileError, setFileError] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [analyzeStep, setAnalyzeStep] = useState(0);

  const [activeTab, setActiveTab] = useState("suggestions");

  const [suggestions, setSuggestions] = useState(null);
  const [suggestLoading, setSuggestLoading] = useState(false);
  const [suggestError, setSuggestError] = useState("");

  const [modelA, setModelA] = useState("");
  const [modelB, setModelB] = useState("");
  const [compareLoading, setCompareLoading] = useState(false);
  const [compareResults, setCompareResults] = useState(null);

  const [chatMessages, setChatMessages] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState("");
  const [chatDraft, setChatDraft] = useState("");
  const [chatFocusSignal, setChatFocusSignal] = useState(0);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  const refreshBackendStatus = useCallback(async () => {
    const ok = await checkHealth();
    setApiOnline(ok);
    return ok;
  }, []);

  useEffect(() => {
    let cancelled = false;
    checkHealth().then((ok) => {
      if (!cancelled) setApiOnline(ok);
    });
    getModels().then(({ models, default: def }) => {
      if (cancelled) return;
      setAvailableModels(models);
      const ids = models.map((m) => m.id);
      setSelectedModel((prev) => {
        const primary =
          prev && ids.includes(prev) ? prev : def || ids[0] || "";
        setModelA((curA) => (curA && ids.includes(curA) ? curA : primary));
        setModelB((curB) => {
          if (curB && ids.includes(curB)) return curB;
          return (
            ids.find((id) => id !== primary && id.endsWith(":free")) ||
            ids.find((id) => id !== primary) ||
            primary
          );
        });
        return primary;
      });
    });

    const interval = setInterval(() => {
      checkHealth().then((ok) => {
        if (!cancelled) setApiOnline(ok);
      });
    }, 30000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    if (!loading) return;
    const t1 = setTimeout(() => setAnalyzeStep(1), 650);
    return () => clearTimeout(t1);
  }, [loading]);

  const handleModelSelect = (id) => {
    setSelectedModel(id);
    localStorage.setItem(MODEL_STORAGE_KEY, id);
  };

  const fetchSuggestionsForAnalysis = async (analysis, jdText, modelId) => {
    setSuggestLoading(true);
    setSuggestError("");
    try {
      const s = await getSuggestions(analysis, jdText, modelId);
      setSuggestions(s);
    } catch (err) {
      setSuggestError(err.message || "Could not load AI suggestions.");
    } finally {
      setSuggestLoading(false);
    }
  };

  const runAnalysis = async (targetFile, targetJd) => {
    setError("");
    setResult(null);
    setSuggestions(null);
    setSuggestError("");
    setCompareResults(null);
    setChatMessages([]);
    setChatError("");

    if (!targetFile) {
      setError("Please upload a resume (PDF or DOCX).");
      return;
    }
    if (!targetJd.trim()) {
      setError("Please paste a job description.");
      return;
    }

    setAnalyzeStep(0);
    setLoading(true);
    try {
      const data = await analyzeResume(targetFile, targetJd);
      setAnalyzeStep(2);
      setApiOnline(true);
      setResult(data);
      setChatMessages([CHAT_GREETING]);
      setActiveTab("suggestions");
      fetchSuggestionsForAnalysis(data, targetJd, selectedModel);
    } catch (err) {
      setError(err.message || "Analysis failed.");
      refreshBackendStatus();
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    runAnalysis(file, jobDescription);
  };

  const handleLoadSampleDemo = () => {
    const sampleFile = createSampleResumeFile();
    const sampleJd = SAMPLE_JDS[0].text;
    setFileError("");
    setFile(sampleFile);
    setJobDescription(sampleJd);
    runAnalysis(sampleFile, sampleJd);
  };

  const handleRunCompare = async () => {
    if (!result || !modelA || !modelB) return;
    setCompareLoading(true);
    const settled = await Promise.allSettled([
      getSuggestions(result, jobDescription, modelA),
      getSuggestions(result, jobDescription, modelB),
    ]);
    const normalizeEntry = (outcome) =>
      outcome.status === "fulfilled"
        ? { status: "fulfilled", value: outcome.value }
        : {
            status: "rejected",
            reason: outcome.reason?.message || "Model request failed.",
          };
    setCompareResults({
      a: normalizeEntry(settled[0]),
      b: normalizeEntry(settled[1]),
    });
    setCompareLoading(false);
  };

  const handleSendChat = async (text) => {
    if (!result || chatLoading) return;
    const trimmed = text.trim();
    if (!trimmed) return;
    const nextMessages = [...chatMessages, { role: "user", content: trimmed }];
    setChatMessages(nextMessages);
    setChatError("");
    setChatLoading(true);
    try {
      const payloadHistory = nextMessages.map((m) => ({
        role: m.role,
        content: m.content,
      }));
      const res = await sendChatMessage(
        payloadHistory,
        result,
        jobDescription,
        selectedModel
      );
      setChatMessages([
        ...nextMessages,
        {
          role: "assistant",
          content: res.reply,
          model: res.model,
          latencyMs: res.latencyMs,
          requestedModel: res.requestedModel,
        },
      ]);
    } catch (err) {
      setChatError(err.message || "Could not get a reply.");
    } finally {
      setChatLoading(false);
    }
  };

  const handleAskMissingSkill = (skill) => {
    setActiveTab("chat");
    setChatDraft(
      `How can I authentically highlight ${skill} on my resume for this role?`
    );
    setChatFocusSignal((n) => n + 1);
  };

  const handleReset = () => {
    setFile(null);
    setFileError("");
    setJobDescription("");
    setResult(null);
    setError("");
    setSuggestions(null);
    setSuggestError("");
    setCompareResults(null);
    setChatMessages([]);
    setChatError("");
    setChatDraft("");
  };

  const canSubmit = Boolean(file) && jobDescription.trim().length > 0 && !loading;

  return (
    <div className="shell">
      <header className="topbar no-print">
        <div className="topbar__inner">
          <div className="topbar__brand">
            <span className="wordmark">
              <span className="wordmark__serif">Resume Screener</span>
              <span className="wordmark__badge">ATS</span>
            </span>
            <button
              type="button"
              className={`health-pill health-pill--${
                apiOnline === true
                  ? "online"
                  : apiOnline === false
                  ? "offline"
                  : "checking"
              }`}
              onClick={refreshBackendStatus}
              title="Click to re-check backend API status"
            >
              <span className="health-pill__dot" aria-hidden="true" />
              <span className="mono">
                {apiOnline === true
                  ? "API Connected"
                  : apiOnline === false
                  ? "Offline"
                  : "Checking API"}
              </span>
            </button>
          </div>

          <div className="topbar__controls">
            <div className="topbar__model">
              <ModelSelector
                models={availableModels}
                selectedId={selectedModel}
                onSelect={handleModelSelect}
                disabled={loading}
                compact
                ariaLabel="Global AI model"
              />
            </div>

            <button
              type="button"
              className="theme-toggle"
              onClick={() =>
                setTheme((prev) => (prev === "light" ? "dark" : "light"))
              }
              aria-label={`Switch to ${
                theme === "light" ? "dark" : "light"
              } theme`}
            >
              <span className="mono">
                {theme === "light" ? "DARK" : "LIGHT"}
              </span>
            </button>

            <a
              href="https://raghvendrasingh-01.github.io/"
              className="portfolio-link"
            >
              ← Back to Portfolio
            </a>
          </div>
        </div>
      </header>

      <div className="workspace-container">
        <section className="editorial-intro no-print">
          <p className="eyebrow">AI Resume Screening System</p>
          <h1 className="editorial-intro__title">
            Precision Resume Audit &amp; Multi-Model ATS Guidance
          </h1>
          <p className="editorial-intro__sub">
            Upload a PDF or DOCX resume and target job description for vector semantic scoring, interactive skill-gap triage, and side-by-side LLM coaching.
          </p>
        </section>

        <main className="workspace-grid">
          <aside className="input-rail no-print">
            <div className="surface-card input-rail__card">
              <form onSubmit={handleSubmit} className="rail-form">
                <div className="rail-field">
                  <div className="rail-field__head">
                    <label id="resume-label" className="eyebrow">
                      01 · Candidate Resume
                    </label>
                    <button
                      type="button"
                      className="demo-link"
                      onClick={handleLoadSampleDemo}
                      disabled={loading}
                    >
                      Load Sample Resume + JD
                    </button>
                  </div>
                  <FileDropzone
                    file={file}
                    onFileSelected={setFile}
                    onError={setFileError}
                    error={fileError}
                    disabled={loading}
                    labelledBy="resume-label"
                  />
                </div>

                <div className="rail-field">
                  <div className="rail-field__head">
                    <label htmlFor="jd-input" className="eyebrow">
                      02 · Job Description
                    </label>
                    <span className="rail-field__count mono tnum">
                      {jobDescription.length} chars
                    </span>
                  </div>

                  <div className="sample-jd-chips" role="group" aria-label="Sample job descriptions">
                    {SAMPLE_JDS.map((sample) => (
                      <button
                        key={sample.id}
                        type="button"
                        className="jd-chip"
                        onClick={() => setJobDescription(sample.text)}
                        disabled={loading}
                      >
                        {sample.label}
                      </button>
                    ))}
                  </div>

                  <textarea
                    id="jd-input"
                    className="textarea"
                    placeholder="Paste the target job description or pick a sample role chip above…"
                    value={jobDescription}
                    onChange={(e) => setJobDescription(e.target.value)}
                    rows={9}
                    disabled={loading}
                  />
                </div>

                <div className="rail-actions">
                  <button
                    type="submit"
                    className="btn btn--primary rail-actions__submit"
                    disabled={!canSubmit}
                  >
                    {loading ? "Running ATS Audit…" : "Run ATS Analysis"}
                  </button>
                  <button
                    type="button"
                    className="btn btn--outline"
                    onClick={handleReset}
                    disabled={loading}
                  >
                    Reset
                  </button>
                </div>

                {loading && <AnalyzeProgress activeStep={analyzeStep} />}
                {error && <p className="alert alert--error">{error}</p>}
              </form>
            </div>
          </aside>

          <section className="dossier-col">
            {loading && (
              <div className="surface-card dossier-placeholder">
                <span className="eyebrow">Processing Pipeline</span>
                <h2 className="dossier-placeholder__title">
                  Building Candidate Dossier
                </h2>
                <p className="dossier-placeholder__sub">
                  Parsing document structure, computing MiniLM embeddings, and auditing required skills.
                </p>
                <AnalyzeProgress activeStep={analyzeStep} />
              </div>
            )}

            {!loading && !result && (
              <div className="surface-card dossier-placeholder">
                <span className="eyebrow">Awaiting Input</span>
                <h2 className="dossier-placeholder__title">
                  Ready for ATS Evaluation
                </h2>
                <p className="dossier-placeholder__sub">
                  Attach a PDF or DOCX resume and a job description on the left, or launch an instant demonstration with realistic engineering data.
                </p>
                <div className="dossier-placeholder__steps">
                  <div className="preview-step">
                    <span className="mono tnum">01</span>
                    <span>Semantic &amp; section-level embedding score</span>
                  </div>
                  <div className="preview-step">
                    <span className="mono tnum">02</span>
                    <span>Interactive matched vs. missing skill matrix</span>
                  </div>
                  <div className="preview-step">
                    <span className="mono tnum">03</span>
                    <span>Parallel 2-model rewrite comparison &amp; coach</span>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={handleLoadSampleDemo}
                >
                  Load Sample Resume + JD
                </button>
              </div>
            )}

            {!loading && result && (
              <div className="dossier-stack">
                <div className="surface-card dossier-card">
                  <ScoreBar
                    result={result}
                    jobDescription={jobDescription}
                    suggestions={suggestions}
                  />
                  <ScoreBreakdown result={result} />
                  <SkillList
                    skills={result.skills}
                    onAskMissingSkill={handleAskMissingSkill}
                  />
                </div>

                <div className="surface-card intel-card no-print">
                  <div className="intel-tabs" role="tablist" aria-label="AI Intelligence Panels">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === "suggestions"}
                      className={`intel-tab${
                        activeTab === "suggestions" ? " intel-tab--active" : ""
                      }`}
                      onClick={() => setActiveTab("suggestions")}
                    >
                      AI Suggestions
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === "compare"}
                      className={`intel-tab${
                        activeTab === "compare" ? " intel-tab--active" : ""
                      }`}
                      onClick={() => setActiveTab("compare")}
                    >
                      Compare Models
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === "chat"}
                      className={`intel-tab${
                        activeTab === "chat" ? " intel-tab--active" : ""
                      }`}
                      onClick={() => setActiveTab("chat")}
                    >
                      Resume Coach Chat
                    </button>
                  </div>

                  {activeTab === "chat" ? (
                    <ChatBox
                      messages={chatMessages}
                      onSend={handleSendChat}
                      loading={chatLoading}
                      error={chatError}
                      suggestions={buildChatSuggestions(result)}
                      inputValue={chatDraft}
                      onInputChange={setChatDraft}
                      models={availableModels}
                      focusSignal={chatFocusSignal}
                    />
                  ) : (
                    <AiSuggestions
                      loading={suggestLoading}
                      error={suggestError}
                      suggestions={suggestions}
                      onRegenerate={() =>
                        fetchSuggestionsForAnalysis(
                          result,
                          jobDescription,
                          selectedModel
                        )
                      }
                      models={availableModels}
                      selectedModel={selectedModel}
                      compareMode={activeTab === "compare"}
                      onToggleCompareMode={(next) =>
                        setActiveTab(next ? "compare" : "suggestions")
                      }
                      modelA={modelA}
                      onSelectModelA={setModelA}
                      modelB={modelB}
                      onSelectModelB={setModelB}
                      compareLoading={compareLoading}
                      compareResults={compareResults}
                      onRunCompare={handleRunCompare}
                    />
                  )}
                </div>
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}
