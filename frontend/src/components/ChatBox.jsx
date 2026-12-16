import { useEffect, useRef } from "react";
import DecryptedText from "./reactbits/DecryptedText";

const DEFAULT_SUGGESTIONS = [
  "How can I improve my résumé for this role?",
  "What interview questions should I prepare for?",
  "How do I optimize for ATS?",
];

function formatLatency(ms) {
  if (!Number.isFinite(ms) || ms <= 0) return "";
  return `${(ms / 1000).toFixed(1)}s`;
}

const INLINE_PATTERN =
  /(\*\*[^*]+\*\*|__[^_]+__|\*[^*\n]+\*|_[^_\n]+_|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)\s]+\))/g;

function renderInline(text, keyPrefix) {
  const parts = String(text).split(INLINE_PATTERN);
  return parts.map((part, index) => {
    const key = `${keyPrefix}-${index}`;
    if (!part) return null;

    if (
      (part.startsWith("**") && part.endsWith("**")) ||
      (part.startsWith("__") && part.endsWith("__"))
    ) {
      return <strong key={key}>{renderInline(part.slice(2, -2), key)}</strong>;
    }
    if (
      (part.startsWith("*") && part.endsWith("*") && part.length > 2) ||
      (part.startsWith("_") && part.endsWith("_") && part.length > 2)
    ) {
      return <em key={key}>{renderInline(part.slice(1, -1), key)}</em>;
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code key={key} className="chat-md__code">
          {part.slice(1, -1)}
        </code>
      );
    }
    const link = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
    if (link) {
      return (
        <a
          key={key}
          href={link[2]}
          target="_blank"
          rel="noreferrer noopener"
        >
          {link[1]}
        </a>
      );
    }
    return part;
  });
}

function parseChatBlocks(text) {
  const lines = String(text || "")
    .replace(/\r\n/g, "\n")
    .split("\n");
  const blocks = [];
  let list = null;

  const startList = (type) => {
    list = { type, items: [] };
    blocks.push(list);
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (!line) {
      list = null;
      continue;
    }
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(line)) {
      blocks.push({ type: "hr" });
      list = null;
      continue;
    }

    const heading = line.match(/^#{1,4}\s+(.+)$/);
    if (heading) {
      blocks.push({ type: "h", text: heading[1] });
      list = null;
      continue;
    }

    const bullet = line.match(/^(?:[-*•])\s+(.+)$/);
    if (bullet) {
      if (!list || list.type !== "ul") startList("ul");
      list.items.push(bullet[1]);
      continue;
    }

    const numbered = line.match(/^\d+[.)]\s+(.+)$/);
    if (numbered) {
      if (!list || list.type !== "ol") startList("ol");
      list.items.push(numbered[1]);
      continue;
    }

    if (list) {
      const lastIndex = list.items.length - 1;
      list.items[lastIndex] = `${list.items[lastIndex]} ${line}`;
      continue;
    }

    const quote = line.match(/^>\s?(.*)$/);
    if (quote) {
      blocks.push({ type: "quote", text: quote[1] });
      continue;
    }

    const previous = blocks[blocks.length - 1];
    if (previous?.type === "p") {
      previous.text = `${previous.text} ${line}`;
    } else {
      blocks.push({ type: "p", text: line });
    }
  }

  return blocks;
}

function ChatText({ text }) {
  const blocks = parseChatBlocks(text);

  return (
    <div className="chat-msg__body chat-md">
      {blocks.map((block, blockIndex) => {
        const key = `b-${blockIndex}`;
        if (block.type === "hr") return <hr key={key} />;
        if (block.type === "h") {
          return (
            <h4 key={key} className="chat-md__heading">
              {renderInline(block.text, key)}
            </h4>
          );
        }
        if (block.type === "ul" || block.type === "ol") {
          const ListTag = block.type === "ol" ? "ol" : "ul";
          return (
            <ListTag key={key}>
              {block.items.map((item, itemIndex) => (
                <li key={`${key}-${itemIndex}`}>
                  {renderInline(item, `${key}-${itemIndex}`)}
                </li>
              ))}
            </ListTag>
          );
        }
        if (block.type === "quote") {
          return (
            <blockquote key={key}>
              {renderInline(block.text, key)}
            </blockquote>
          );
        }
        return <p key={key}>{renderInline(block.text, key)}</p>;
      })}
    </div>
  );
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

  const modelNameOf = (id) => models.find((m) => m.id === id)?.name || id;

  return (
    <div className="chat">
      <header className="chat__head">
        <div>
          <p className="eyebrow">Grounded coach</p>
          <h3 className="chat__title">Ask the fine print.</h3>
          <p className="chat__sub">
            Retrieval-grounded in your uploaded résumé, the target JD, and the
            skill-gap matrix.
          </p>
        </div>
        <span className="chat__context mono">
          <span className="dot dot--success" />
          Context loaded
        </span>
      </header>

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
            <article
              key={i}
              className={`chat-msg chat-msg--${isUser ? "user" : "coach"}`}
            >
              <div className="chat-msg__meta">
                <span className="chat-msg__role mono">
                  {isUser ? "Candidate" : "Coach"}
                </span>
                {!isUser && m.model && (
                  <span className="chat-msg__model mono" title={m.model}>
                    {modelNameOf(m.model)}
                  </span>
                )}
                {!isUser && latency && (
                  <span className="chat-msg__latency mono tnum">{latency}</span>
                )}
                {didFailover && (
                  <span className="chat-msg__failover mono">
                    Failover → {m.model}
                  </span>
                )}
              </div>
              <ChatText text={m.content} />
            </article>
          );
        })}

        {loading && (
          <article className="chat-msg chat-msg--coach chat-msg--typing">
            <div className="chat-msg__meta">
              <span className="chat-msg__role mono">Coach</span>
            </div>
            <div className="chat-msg__body chat-typing">
              <span className="chat-typing__dots" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              <span className="mono">
                <DecryptedText
                  text="Reading the fine print"
                  animateOn="view"
                  speed={30}
                  maxIterations={9}
                  className="chat-typing__text"
                  encryptedClassName="chat-typing__char"
                />
              </span>
            </div>
          </article>
        )}
        <div ref={endRef} />
      </div>

      {chips.length > 0 && !loading && (
        <div className="chat__chips" role="group" aria-label="Suggested questions">
          {chips.map((s) => (
            <button
              key={s}
              type="button"
              className="chat-chip"
              onClick={() => !loading && onSend(s)}
            >
              <span className="mono" aria-hidden="true">
                ↳
              </span>
              {s}
            </button>
          ))}
        </div>
      )}

      {error && <p className="alert alert--error">{error}</p>}

      <form className="chat__form" onSubmit={submit}>
        <div className="chat__input-wrap">
          <span className="chat__input-label mono" aria-hidden="true">
            Message
          </span>
          <textarea
            ref={inputRef}
            className="chat__input"
            placeholder="Ask about a missing skill, a bullet rewrite, or interview prep…"
            value={inputValue}
            onChange={(e) => onInputChange(e.target.value)}
            onKeyDown={onKeyDown}
            disabled={loading}
            rows={2}
            aria-label="Chat message"
          />
        </div>
        <button
          type="submit"
          className="btn btn--primary chat__send"
          disabled={loading || !inputValue.trim()}
        >
          Send
          <span aria-hidden="true">↗</span>
        </button>
      </form>

      <p className="chat__hint mono">
        Enter to send · Shift + Enter for a new line
      </p>
    </div>
  );
}
