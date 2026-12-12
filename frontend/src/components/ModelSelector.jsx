import { useEffect, useMemo, useRef, useState } from "react";

const PROVIDER_ORDER = [
  "OpenRouter Auto",
  "Meta",
  "Google",
  "Mistral",
  "DeepSeek",
];

function normalizeProvider(provider) {
  if (!provider) return "Other";
  if (provider.toLowerCase() === "openrouter") return "OpenRouter Auto";
  return provider;
}

function getModelBadges(model) {
  if (!model) return [];
  const id = (model.id || "").toLowerCase();
  const name = (model.name || "").toLowerCase();
  const badges = [];

  if (id.endsWith(":free") || id === "openrouter/free") {
    badges.push({ label: "FREE", variant: "free" });
  }
  if (
    id.includes("deepseek-r1") ||
    id.includes("reasoning") ||
    name.includes("reasoning") ||
    id.includes("405b")
  ) {
    badges.push({ label: "REASONING", variant: "reasoning" });
  } else if (
    id.includes("flash") ||
    id.includes("mini") ||
    id.includes("3b") ||
    id.includes("24b") ||
    id.includes("26b") ||
    id === "openrouter/free"
  ) {
    badges.push({ label: "FAST", variant: "fast" });
  }

  return badges;
}

export default function ModelSelector({
  models,
  selectedId,
  onSelect,
  disabled = false,
  compact = false,
  ariaLabel = "Select AI model",
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const ref = useRef(null);
  const listRef = useRef(null);

  const { groups, flatModels } = useMemo(() => {
    const map = new Map();
    for (const m of models) {
      const groupName = normalizeProvider(m.provider);
      if (!map.has(groupName)) map.set(groupName, []);
      map.get(groupName).push(m);
    }

    const sortedKeys = Array.from(map.keys()).sort((a, b) => {
      const ia = PROVIDER_ORDER.indexOf(a);
      const ib = PROVIDER_ORDER.indexOf(b);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.localeCompare(b);
    });

    const grouped = [];
    const flat = [];
    for (const provider of sortedKeys) {
      const items = map.get(provider);
      grouped.push({
        provider,
        items: items.map((item) => {
          const flatIndex = flat.length;
          flat.push(item);
          return { ...item, flatIndex };
        }),
      });
    }
    return { groups: grouped, flatModels: flat };
  }, [models]);

  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const toggleOpen = () => {
    if (disabled) return;
    setOpen((o) => {
      const next = !o;
      if (next) {
        const idx = Math.max(
          0,
          flatModels.findIndex((m) => m.id === selectedId)
        );
        setActiveIndex(idx);
      }
      return next;
    });
  };

  useEffect(() => {
    if (open && listRef.current) {
      const activeEl = listRef.current.querySelector(
        `[data-flat-index="${activeIndex}"]`
      );
      activeEl?.scrollIntoView({ block: "nearest" });
    }
  }, [open, activeIndex]);

  const selected = flatModels.find((m) => m.id === selectedId);
  const selectedBadges = getModelBadges(selected);

  const commit = (id) => {
    onSelect(id);
    setOpen(false);
  };

  const onTriggerKeyDown = (e) => {
    if (disabled) return;
    if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      const idx = Math.max(
        0,
        flatModels.findIndex((m) => m.id === selectedId)
      );
      setActiveIndex(idx);
      setOpen(true);
    }
  };

  const onListKeyDown = (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(flatModels.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      const m = flatModels[activeIndex];
      if (m) commit(m.id);
    } else if (e.key === "Home") {
      e.preventDefault();
      setActiveIndex(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setActiveIndex(flatModels.length - 1);
    }
  };

  return (
    <div
      ref={ref}
      className={`model-selector${compact ? " model-selector--compact" : ""}${
        open ? " model-selector--open" : ""
      }`}
    >
      <button
        type="button"
        className="model-selector__trigger"
        onClick={toggleOpen}
        onKeyDown={onTriggerKeyDown}
        disabled={disabled || flatModels.length === 0}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={
          selected
            ? `${ariaLabel}: ${selected.name} (${normalizeProvider(
                selected.provider
              )})`
            : ariaLabel
        }
      >
        <span className="model-selector__trigger-left">
          <span className="model-selector__name">
            {selected?.name ?? (flatModels.length ? "Select model" : "Models unavailable")}
          </span>
          {selected && (
            <span className="model-selector__meta-row">
              <span className="model-selector__provider">
                {normalizeProvider(selected.provider)}
              </span>
              {selectedBadges.map((b) => (
                <span
                  key={b.label}
                  className={`mono-badge mono-badge--${b.variant}`}
                >
                  {b.label}
                </span>
              ))}
            </span>
          )}
        </span>
        <svg
          className="model-selector__chevron"
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
            clipRule="evenodd"
          />
        </svg>
      </button>

      {open && (
        <div
          className="model-selector__dropdown"
          role="listbox"
          tabIndex={-1}
          aria-label="AI models grouped by provider"
          aria-activedescendant={
            flatModels[activeIndex] ? `model-opt-${activeIndex}` : undefined
          }
          onKeyDown={onListKeyDown}
          ref={(node) => {
            listRef.current = node;
            node?.focus();
          }}
        >
          {groups.map((group) => (
            <div key={group.provider} className="model-selector__group" role="group" aria-label={group.provider}>
              <div className="model-selector__group-label">
                <span>{group.provider}</span>
                <span className="model-selector__group-count tnum">
                  {group.items.length}
                </span>
              </div>
              {group.items.map((m) => {
                const badges = getModelBadges(m);
                const isSelected = m.id === selectedId;
                const isActive = m.flatIndex === activeIndex;
                return (
                  <button
                    type="button"
                    key={m.id}
                    id={`model-opt-${m.flatIndex}`}
                    data-flat-index={m.flatIndex}
                    role="option"
                    aria-selected={isSelected}
                    className={`model-selector__option${
                      isSelected ? " model-selector__option--selected" : ""
                    }${isActive ? " model-selector__option--active" : ""}`}
                    onMouseEnter={() => setActiveIndex(m.flatIndex)}
                    onClick={() => commit(m.id)}
                  >
                    <span className="model-selector__option-left">
                      <span className="model-selector__option-name">
                        {m.name}
                      </span>
                      <span className="model-selector__option-id tnum">
                        {m.id}
                      </span>
                    </span>
                    <span className="model-selector__option-right">
                      {badges.map((b) => (
                        <span
                          key={b.label}
                          className={`mono-badge mono-badge--${b.variant}`}
                        >
                          {b.label}
                        </span>
                      ))}
                      {isSelected && (
                        <span className="model-selector__check" aria-hidden="true">
                          ✓
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
