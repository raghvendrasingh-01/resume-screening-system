import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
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
import SideRail from "./components/SideRail";
import MobileHeader from "./components/MobileHeader";
import Hero from "./components/Hero";
import Marquee from "./components/Marquee";
import SectionHead from "./components/SectionHead";
import Method from "./components/Method";
import SiteFooter from "./components/SiteFooter";
import ClickSpark from "./components/reactbits/ClickSpark";
import DecryptedText from "./components/reactbits/DecryptedText";
import useActiveSection from "./hooks/useActiveSection";

const SECTION_IDS = ["overview", "screening-room", "method"];

const CHAT_GREETING = {
  role: "assistant",
  content:
    "The dossier is open. I have your résumé, the target job, the ATS breakdown, and the skill-gap matrix in front of me. Ask about a missing skill, a bullet rewrite, or interview prep.",
};

const ANALYZE_STEPS = [
  { label: "Extract text", short: "Extract" },
  { label: "Score semantics", short: "Score" },
  { label: "Build readout", short: "Readout" },
];

const INTEL_TABS = [
  { id: "suggestions", number: "01", label: "Suggestions" },
  { id: "compare", number: "02", label: "Compare" },
  { id: "chat", number: "03", label: "Coach" },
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
      `How can I authentically highlight ${topSkill} on my résumé for this role?`
    );
  }
  if (score < 50) {
    chips.push("Why is my ATS match score low, and what should I fix first?");
  } else if (score < 75) {
    chips.push("What high-leverage edits would push this résumé above 75?");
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

function AnalyzeProgress({ activeStep, compact = false }) {
  return (
    <ol
      className={`pipeline${compact ? " pipeline--compact" : ""}`}
      aria-label="Analysis progress"
    >
      {ANALYZE_STEPS.map((step, idx) => {
        const state =
          idx < activeStep ? "done" : idx === activeStep ? "active" : "pending";
        return (
          <li key={step.label} className={`pipeline__step pipeline__step--${state}`}>
            <span className="pipeline__marker mono">
              {state === "done" ? "✓" : `0${idx + 1}`}
            </span>
            <span className="pipeline__label">{step.label}</span>
            <span className="pipeline__state mono">
              {state === "done" ? "OK" : state === "active" ? "RUN" : "WAIT"}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function EmptyReadout({ onDemo, loading }) {
  return (
    <div className="panel readout-empty">
      <header className="panel__head">
        <span className="mono">Readout / standby</span>
        <span className="mono">No specimen</span>
      </header>

      <div className="readout-empty__body">
        <div className="readout-empty__figure" aria-hidden="true">
          <span>00</span>
          <i />
        </div>
        <div className="readout-empty__copy">
          <p className="eyebrow">Awaiting input</p>
          <h3>No specimen on the table.</h3>
          <p>
            Attach a PDF or DOCX résumé and a target job description on the
            left, or run the sample dossier to see the instrument in motion.
          </p>
          <button
            type="button"
            className="btn btn--outline"
            onClick={onDemo}
            disabled={loading}
          >
            Load sample dossier
            <span className="btn__arrow" aria-hidden="true">
              →
            </span>
          </button>
        </div>
      </div>

      <ul className="readout-empty__list">
        <li>
          <span className="mono">01</span>
          <div>
            <strong>Semantic score</strong>
            <span>Embedding similarity against the target role.</span>
          </div>
        </li>
        <li>
          <span className="mono">02</span>
          <div>
            <strong>Skill-gap matrix</strong>
            <span>Matched and missing skills, ranked by JD frequency.</span>
          </div>
        </li>
        <li>
          <span className="mono">03</span>
          <div>
            <strong>AI readout</strong>
            <span>Gap advice, bullet rewrites, and a grounded coach.</span>
          </div>
        </li>
      </ul>
    </div>
  );
}

function ProcessingReadout({ activeStep }) {
  return (
    <div className="panel processing-panel">
      <header className="panel__head">
        <span className="mono">Readout / processing</span>
        <span className="mono">
          <DecryptedText
            text="PLEASE HOLD"
            animateOn="view"
            speed={38}
            maxIterations={8}
            className="processing-panel__decrypt"
            encryptedClassName="processing-panel__decrypt-char"
          />
        </span>
      </header>

      <div className="processing-panel__body">
        <div className="processing-panel__figure" aria-hidden="true">
          <span className="mono">ATS</span>
          <span className="processing-panel__scan" />
          <span className="processing-panel__corner processing-panel__corner--tl" />
          <span className="processing-panel__corner processing-panel__corner--br" />
        </div>

        <div className="processing-panel__copy">
          <p className="eyebrow">Analysis in progress</p>
          <h3>Building the dossier.</h3>
          <p>
            Parsing document structure, computing MiniLM embeddings, and
            auditing required skills.
          </p>
          <AnalyzeProgress activeStep={activeStep} compact />
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return saved === "dark" ? "dark" : "light";
  });
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const activeSection = useActiveSection(SECTION_IDS);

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

  const readoutRef = useRef(null);

  useLayoutEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    document.documentElement.style.colorScheme = theme;
    localStorage.setItem(THEME_STORAGE_KEY, theme);
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", theme === "dark" ? "#0B0E0B" : "#F1EDE2");
  }, [theme]);

  // Smooth, origin-aware paper <-> night reveal. Uses the View Transitions
  // API when available (clip-path circle grows from the toggle button) and
  // falls back to a short, color-only CSS crossfade. Reduced-motion users get
  // an immediate swap.
  const handleThemeChange = useCallback(
    (nextTheme, event) => {
      if (nextTheme === theme) return;
      const root = document.documentElement;
      const reduceMotion =
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (reduceMotion) {
        setTheme(nextTheme);
        return;
      }

      if (typeof document.startViewTransition !== "function") {
        root.classList.add("theme-transition");
        setTheme(nextTheme);
        window.setTimeout(() => root.classList.remove("theme-transition"), 420);
        return;
      }

      const button = event?.currentTarget;
      const rect = button?.getBoundingClientRect?.();
      const x = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
      const y = rect ? rect.top + rect.height / 2 : window.innerHeight / 2;
      const radius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      root.style.setProperty("--theme-x", `${x}px`);
      root.style.setProperty("--theme-y", `${y}px`);
      root.style.setProperty("--theme-radius", `${radius}px`);

      // Freeze per-element color transitions while the browser snapshots the
      // old/new themes, so both snapshots are clean and the reveal is crisp.
      root.classList.add("theme-switching");
      const transition = document.startViewTransition(() => {
        flushSync(() => setTheme(nextTheme));
      });
      const cleanup = () => root.classList.remove("theme-switching");
      transition.finished.then(cleanup, cleanup);
    },
    [theme]
  );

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
    if (!loading) return undefined;
    const t1 = setTimeout(() => setAnalyzeStep(1), 650);
    return () => clearTimeout(t1);
  }, [loading]);

  const handleModelSelect = (id) => {
    setSelectedModel(id);
    localStorage.setItem(MODEL_STORAGE_KEY, id);
  };

  const fetchSuggestionsForAnalysis = async (
    analysis,
    jdText,
    modelId,
    refresh = false
  ) => {
    setSuggestLoading(true);
    setSuggestError("");
    try {
      const s = await getSuggestions(analysis, jdText, modelId, refresh);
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
      setError("Please upload a résumé (PDF or DOCX).");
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

      if (window.matchMedia("(max-width: 1023px)").matches) {
        window.setTimeout(() => {
          readoutRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        }, 160);
      }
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
      `How can I authentically highlight ${skill} on my résumé for this role?`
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
    setActiveTab("suggestions");
  };

  const canSubmit = Boolean(file) && jobDescription.trim().length > 0 && !loading;

  return (
    <ClickSpark
      sparkColor={theme === "dark" ? "#ff5a36" : "#e23d1b"}
      sparkSize={12}
      sparkRadius={26}
      sparkCount={6}
      sparkWidth={1.4}
      duration={430}
      easing="ease-out"
      shape="line"
      randomness={0.35}
      glow={0.18}
      layer="front"
    >
      <a className="skip-link" href="#screening-room">
        Skip to screening room
      </a>

      <div className="site">
        <SideRail
          theme={theme}
          onThemeChange={handleThemeChange}
          apiOnline={apiOnline}
          refreshBackendStatus={refreshBackendStatus}
          activeSection={activeSection}
        />

        <MobileHeader
          apiOnline={apiOnline}
          theme={theme}
          onThemeChange={handleThemeChange}
          activeSection={activeSection}
          open={mobileNavOpen}
          onOpenChange={setMobileNavOpen}
        />

        <main className="site__main">
          <Hero onDemo={handleLoadSampleDemo} loading={loading} />
          <Marquee />

          <section id="screening-room" className="workbench">
            <div className="container">
              <SectionHead
                number="01"
                kicker="The screening room"
                title="Submit a specimen."
                note="PDF / DOCX · 5 MB max · vector scoring"
              />

              <div className="workbench__grid">
                <aside className="intake no-print">
                  <div className="panel panel--intake">
                    <header className="panel__head">
                      <span className="mono">Case intake</span>
                      <span className="mono">Form 01-A</span>
                    </header>

                    <form onSubmit={handleSubmit} className="intake__form">
                      <div className="field">
                        <div className="field__head">
                          <label id="resume-label" className="field__label">
                            <span className="field__num mono">01</span>
                            Candidate résumé
                          </label>
                          <button
                            type="button"
                            className="text-btn"
                            onClick={handleLoadSampleDemo}
                            disabled={loading}
                          >
                            Use sample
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

                      <div className="field">
                        <div className="field__head">
                          <label htmlFor="jd-input" className="field__label">
                            <span className="field__num mono">02</span>
                            Target job description
                          </label>
                          <span className="field__count mono tnum">
                            {jobDescription.length} chars
                          </span>
                        </div>

                        <div
                          className="case-files"
                          role="group"
                          aria-label="Sample job descriptions"
                        >
                          {SAMPLE_JDS.map((sample, index) => (
                            <button
                              key={sample.id}
                              type="button"
                              className="case-file"
                              onClick={() => setJobDescription(sample.text)}
                              disabled={loading}
                            >
                              <span className="case-file__letter mono">
                                {String.fromCharCode(65 + index)}
                              </span>
                              <span>{sample.label}</span>
                            </button>
                          ))}
                        </div>

                        <div className="textarea-wrap">
                          <span className="textarea-wrap__gutter mono" aria-hidden="true">
                            JD
                          </span>
                          <textarea
                            id="jd-input"
                            className="textarea"
                            placeholder="Paste the target job description, or pick a case file above…"
                            value={jobDescription}
                            onChange={(e) => setJobDescription(e.target.value)}
                            rows={9}
                            disabled={loading}
                          />
                        </div>
                      </div>

                      <div className="field">
                        <div className="field__head">
                          <span className="field__label">
                            <span className="field__num mono">03</span>
                            AI model
                            <span className="field__optional mono">optional</span>
                          </span>
                          <span className="field__count mono tnum">
                            {availableModels.length} available
                          </span>
                        </div>
                        <ModelSelector
                          models={availableModels}
                          selectedId={selectedModel}
                          onSelect={handleModelSelect}
                          disabled={loading}
                          compact
                          ariaLabel="AI model for suggestions and coaching"
                        />
                      </div>

                      <div className="intake__actions">
                        <button
                          type="submit"
                          className="btn btn--primary btn--block intake__submit"
                          disabled={!canSubmit}
                        >
                          {loading ? "Reading specimen…" : "Run ATS analysis"}
                          <span className="btn__arrow" aria-hidden="true">
                            →
                          </span>
                        </button>
                        <button
                          type="button"
                          className="text-btn text-btn--muted"
                          onClick={handleReset}
                          disabled={loading}
                        >
                          Reset form
                        </button>
                      </div>

                      {loading && <AnalyzeProgress activeStep={analyzeStep} />}
                      {error && <p className="alert alert--error">{error}</p>}

                      <p className="intake__note mono">
                        Files are processed in memory · not stored
                      </p>
                    </form>
                  </div>
                </aside>

                <section
                  className="readout"
                  aria-label="Analysis readout"
                  ref={readoutRef}
                >
                  {loading && <ProcessingReadout activeStep={analyzeStep} />}

                  {!loading && !result && (
                    <EmptyReadout
                      onDemo={handleLoadSampleDemo}
                      loading={loading}
                    />
                  )}

                  {!loading && result && (
                    <div className="readout__stack">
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

                      <div className="panel intel no-print">
                        <div
                          className="intel__tabs"
                          role="tablist"
                          aria-label="AI intelligence panels"
                        >
                          {INTEL_TABS.map((tab) => (
                            <button
                              key={tab.id}
                              type="button"
                              role="tab"
                              id={`intel-tab-${tab.id}`}
                              aria-selected={activeTab === tab.id}
                              aria-controls="intel-panel"
                              className={`intel__tab${
                                activeTab === tab.id ? " is-active" : ""
                              }`}
                              onClick={() => setActiveTab(tab.id)}
                            >
                              <span className="mono">{tab.number}</span>
                              <span>{tab.label}</span>
                            </button>
                          ))}
                        </div>

                        <div
                          id="intel-panel"
                          role="tabpanel"
                          aria-labelledby={`intel-tab-${activeTab}`}
                          className="intel__body"
                        >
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
                                  selectedModel,
                                  true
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

                      <div className="readout__end">
                        <span className="mono">End of readout</span>
                        <button
                          type="button"
                          className="text-btn"
                          onClick={handleReset}
                        >
                          Start a new screening <span aria-hidden="true">↺</span>
                        </button>
                      </div>
                    </div>
                  )}
                </section>
              </div>
            </div>
          </section>

          <Method />
          <SiteFooter />
        </main>
      </div>
    </ClickSpark>
  );
}
