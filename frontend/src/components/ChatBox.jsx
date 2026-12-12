import { useEffect, useRef } from "react";

const DEFAULT_SUGGESTIONS = [
  "How can I improve my resume for this role?",
  "What interview questions should I prepare for?",
  "How do I optimize for ATS?",
];

function formatLatency(ms) {
  if (!Number.isFinite(ms) || ms <= 0) return "";
  return `${(ms / 1000).toFixed(1)}s`;
}

export default function ChatBox({
  messages,
  onSend,
  loading,
  error,
  suggestions,
  inputValue,
  onInputChange,
  models = [],
  focusSignal = 0,
}) {
  const endRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loading]);

  useEffect(() => {
    if (focusSignal > 0) {
      inputRef.current?.focus();
    }
  }, [focusSignal]);

  const submit = (e) => {
    e.preventDefault();
    const text = inputValue.trim();
    if (!text || loading) return;
    onSend(text);
    onInputChange("");
  };

  const onKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit(e);
    }
  };

  const chips =
    suggestions && suggestions.length > 0 ? suggestions : DEFAULT_SUGGESTIONS;

  const modelNameOf = (id) =>
    models.find((m) => m.id === id)?.name || id;

  return (
    <div className="intel-panel">
      <div className="intel-panel__header">
        <div>
          <h3 className="intel-panel__title">Resume Coach Chat</h3>
          <p className="intel-panel__subtitle">
            Retrieval-grounded in your uploaded resume, target JD, and skill gap matrix.
          </p>
        </div>
      </div>

      <div className="chat__log" role="log" aria-live="polite">
        {messages.map((m, i) => {
          const isUser = m.role === "user";
          const didFailover =
            !isUser &&
            Boolean(m.requestedModel) &&
            Boolean(m.model) &&
            m.requestedModel !== m.model;
          const latency = formatLatency(m.latencyMs);

          return (
            <div
              key={i}
              className={`chat-row chat-row--${isUser ? "user" : "assistant"}`}
            >
              <div className="chat-row__meta">
                <span className="chat-row__role mono">
                  {isUser ? "CANDIDATE" : "COACH"}
                </span>
                {!isUser && m.model && (
                  <span className="chat-row__model mono" title={m.model}>
                    {modelNameOf(m.model)}
                  </span>
                )}
                {!isUser && latency && (
                  <span className="chat-row__latency mono tnum">
                    {latency}
                  </span>
                )}
                {didFailover && (
                  <span className="chat-row__failover mono">
                    Failover → {m.model}
                  </span>
                )}
              </div>
              <div
                className={`chat-row__body chat-row__body--${
                  isUser ? "user" : "assistant"
                }`}
              >
                {m.content}
              </div>
            </div>
          );
        })}

        {loading && (
          <div className="chat-row chat-row--assistant">
            <div className="chat-row__meta">
              <span className="chat-row__role mono">COACH</span>
            </div>
            <div className="chat-row__body chat-row__body--assistant chat-row__typing">
              <span className="dot" />
              <span className="dot" />
              <span className="dot" />
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {chips.length > 0 && !loading && (
        <div className="chat__suggestions">
          {chips.map((s) => (
            <button
              key={s}
              type="button"
              className="chip"
              onClick={() => !loading && onSend(s)}
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {error && <p className="alert alert--warn">{error}</p>}

      <form className="chat__form" onSubmit={submit}>
        <textarea
          ref={inputRef}
          className="chat__input"
          placeholder="Ask about a missing skill, bullet rewrite, or interview prep… (Enter to send)"
          value={inputValue}
          onChange={(e) => onInputChange(e.target.value)}
          onKeyDown={onKeyDown}
          disabled={loading}
          rows={2}
          aria-label="Chat message"
        />
        <button
          type="submit"
          className="btn btn--primary chat__send"
          disabled={loading || !inputValue.trim()}
        >
          Send
        </button>
      </form>
    </div>
  );
}
