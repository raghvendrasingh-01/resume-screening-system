"""AI-powered suggestions via OpenRouter.

Given a résumé, a job description, the computed match score, and the skill-gap
analysis, this asks an LLM (through the OpenRouter API) for concise, actionable
career guidance: an honest fit summary, strengths, advice for each missing
skill, résumé improvements, and next steps.

Design notes:
* The API key lives server-side only (config / ``.env``) — it is never sent to
  the browser.
* Suggestions are **best-effort**: any failure (no key, timeout, bad response)
  raises :class:`LLMError`, which the API layer turns into a graceful message
  rather than breaking the core analysis.
* The model output is requested as JSON and parsed defensively (tolerating
  Markdown code fences and surrounding prose) so it works across models.
"""

from __future__ import annotations

import asyncio
import hashlib
import json
import logging
import threading
import time

import httpx

from app.config import get_settings
from app.exceptions import LLMError

logger = logging.getLogger(__name__)

SYSTEM_PROMPT = (
    "You are an expert technical recruiter and career coach. Given a "
    "candidate's résumé, a target job description, a computed semantic match "
    "score, and a skills-gap analysis, give concise, specific, actionable "
    "guidance to improve the candidate's fit for THIS role. Be honest and "
    "constructive; never invent experience the résumé does not show. "
    "Return ONLY valid JSON matching the requested schema — no Markdown, no "
    "commentary outside the JSON."
)

# The JSON shape we ask the model to produce.
_SCHEMA_HINT = {
    "fit_summary": "string — 1-2 sentences, honest overall assessment of fit",
    "strengths": ["string — concrete strengths relative to the JD"],
    "gap_advice": [
        {
            "skill": "string — a missing/weak skill",
            "how_to_address": "string — practical, specific advice",
        }
    ],
    "resume_improvements": [
        "string — formatted as 'Original: <current résumé line or gap> -> Improved: <rewritten ATS-optimized bullet with measurable impact>'"
    ],
    "next_steps": ["string — prioritized actions the candidate should take"],
}


def _build_user_prompt(
    resume_text: str,
    jd_text: str,
    match_score: float,
    matched_skills: list[str],
    missing_skills: list[str],
    max_chars: int,
) -> str:
    """Assemble the user message sent to the LLM.

    The budget is split so the JD gets ~40% and the résumé the remainder;
    shorter JDs leave extra room for the résumé.
    """
    jd_limit = max(1000, (max_chars * 2) // 5)
    jd_slice = jd_text[:jd_limit]
    resume_slice = resume_text[: max(1000, max_chars - len(jd_slice))]
    return (
        f"MATCH SCORE: {match_score:.1f}/100\n\n"
        f"SKILLS PRESENT IN RÉSUMÉ (matched JD skills): "
        f"{', '.join(matched_skills) or 'none detected'}\n"
        f"SKILLS REQUIRED BY JD BUT MISSING FROM RÉSUMÉ: "
        f"{', '.join(missing_skills) or 'none'}\n\n"
        f"=== JOB DESCRIPTION ===\n{jd_slice}\n\n"
        f"=== RÉSUMÉ TEXT ===\n{resume_slice}\n\n"
        "Respond with a single JSON object using EXACTLY these keys: "
        f"{json.dumps(_SCHEMA_HINT)}"
    )


def _parse_json_object(content: str) -> dict:
    """Parse a JSON object from model output, tolerating fences/prose."""
    text = content.strip()
    # Strip Markdown code fences if present.
    if text.startswith("```"):
        text = text.split("```", 2)[1] if "```" in text[3:] else text[3:]
        if text.lstrip().lower().startswith("json"):
            text = text.lstrip()[4:]
    text = text.strip()
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        # Fall back to the first {...} block.
        start, end = text.find("{"), text.rfind("}")
        if start != -1 and end != -1 and end > start:
            return json.loads(text[start : end + 1])
        raise


def _normalise(data: dict) -> dict:
    """Coerce the parsed object into the documented shape with safe defaults."""

    def as_str_list(value) -> list[str]:
        if isinstance(value, list):
            return [str(v).strip() for v in value if str(v).strip()]
        if isinstance(value, str) and value.strip():
            return [value.strip()]
        return []

    gap_advice = []
    for item in data.get("gap_advice", []) or []:
        if isinstance(item, dict):
            skill = str(item.get("skill", "")).strip()
            how = str(item.get("how_to_address", "")).strip()
            if skill or how:
                gap_advice.append({"skill": skill, "how_to_address": how})
        elif isinstance(item, str) and item.strip():
            gap_advice.append({"skill": "", "how_to_address": item.strip()})

    return {
        "fit_summary": str(data.get("fit_summary", "")).strip(),
        "strengths": as_str_list(data.get("strengths")),
        "gap_advice": gap_advice,
        "resume_improvements": as_str_list(data.get("resume_improvements")),
        "next_steps": as_str_list(data.get("next_steps")),
    }


# Fallback models tried (concurrently) when the selected/default model fails.
_FALLBACK_MODELS = [
    "openrouter/free",
    "liquid/lfm-3-1.7b:free",
]

# Remember models that recently failed so later requests skip doomed calls.
# This removes the repeated 402/429 latency on every AI request.
_MODEL_COOLDOWNS: dict[str, float] = {}
_model_cooldown_lock = threading.Lock()


def _cooldown_seconds(status: object) -> float:
    if status in (401, 404):
        return 300.0
    if status in (402, 429):
        # Could be transient free-tier quota; retry after a short pause.
        return 60.0
    if status in (408, "timeout"):
        return 20.0
    if status == "error":
        return 10.0
    if isinstance(status, int) and status >= 500:
        return 20.0
    return 0.0


def _is_cooling(model: str) -> bool:
    with _model_cooldown_lock:
        return _MODEL_COOLDOWNS.get(model, 0.0) > time.monotonic()


def _mark_cooldown(model: str, status: object) -> None:
    seconds = _cooldown_seconds(status)
    if seconds <= 0:
        return
    with _model_cooldown_lock:
        _MODEL_COOLDOWNS[model] = time.monotonic() + seconds


async def _request_model(
    client: httpx.AsyncClient,
    url: str,
    headers: dict[str, str],
    model: str,
    messages: list[dict],
    temperature: float,
    max_tokens: int | None,
) -> tuple[str | None, str, int | str]:
    """Call one model. Returns ``(content_or_none, model, status)``."""
    payload: dict = {
        "model": model,
        "messages": messages,
        "temperature": temperature,
    }
    if max_tokens:
        payload["max_tokens"] = max_tokens
    try:
        response = await client.post(url, json=payload, headers=headers)
    except httpx.TimeoutException:
        logger.warning("OpenRouter timeout for model %s", model)
        return None, model, "timeout"
    except httpx.HTTPError as exc:
        logger.warning("OpenRouter request error for %s: %s", model, exc)
        return None, model, "error"

    if response.status_code in (402, 429):
        logger.warning(
            "OpenRouter %s error on %s (Rate Limited or Unpaid)",
            response.status_code,
            model,
        )
        return None, model, response.status_code

    if response.status_code != 200:
        logger.warning(
            "OpenRouter returned %s on %s: %s",
            response.status_code,
            model,
            response.text[:500],
        )
        return None, model, response.status_code

    try:
        body = response.json()
        content = body["choices"][0]["message"]["content"]
        if not isinstance(content, str) or not content.strip():
            logger.warning("OpenRouter returned empty content from %s", model)
            return None, model, "empty"
        return content, model, 200
    except (KeyError, IndexError, ValueError, TypeError):
        logger.warning("Unexpected response format from %s", model)
        return None, model, "malformed"


async def _openrouter_chat(
    messages: list[dict],
    temperature: float = 0.4,
    model_override: str = "",
    max_tokens: int | None = None,
) -> tuple[str, str]:
    """Send a chat-completion request to OpenRouter and return (reply_text, model_used).

    The selected/default model is tried first. If it fails (or is in a short
    cooldown after a recent 401/402/404/429/timeout), the remaining fallback
    models are raced in parallel and the first successful reply wins. Prompt
    and output sizes are bounded by config for predictable latency.

    Raises:
        LLMError: If AI is not configured, the request fails/times out, or the
            response is malformed after all retries.
    """
    settings = get_settings()
    if not settings.ai_enabled:
        raise LLMError(
            "AI features are not configured. Set OPENROUTER_API_KEY in the "
            "backend environment."
        )

    chosen_model = model_override.strip() or settings.OPENROUTER_MODEL
    ordered = [chosen_model] + [m for m in _FALLBACK_MODELS if m != chosen_model]
    available = [m for m in ordered if not _is_cooling(m)]
    if not available:
        # Everything is cooling down — still allow a fresh attempt rather than
        # failing outright, starting with the user's choice.
        available = ordered

    url = f"{settings.OPENROUTER_BASE_URL.rstrip('/')}/chat/completions"
    headers = {
        "Authorization": f"Bearer {settings.OPENROUTER_API_KEY}",
        "Content-Type": "application/json",
        "X-Title": "AI Resume Screening System",
    }
    timeout = httpx.Timeout(
        settings.LLM_TIMEOUT_SECONDS,
        connect=settings.LLM_CONNECT_TIMEOUT_SECONDS,
    )

    loop = asyncio.get_running_loop()
    deadline = loop.time() + settings.LLM_TOTAL_TIMEOUT_SECONDS
    last_error_status: int | str = 500
    async with httpx.AsyncClient(timeout=timeout) as client:
        # 1) Preferred model first so an explicit user choice is respected.
        primary = available[0]
        content, model_used, status_code = await _request_model(
            client, url, headers, primary, messages, temperature, max_tokens
        )
        if content is not None:
            return content, model_used
        last_error_status = status_code
        _mark_cooldown(primary, status_code)

        # 2) Race the fallbacks concurrently; first valid response wins, but
        # never wait past the overall deadline.
        fallbacks = available[1:]
        if fallbacks:
            tasks = {
                asyncio.create_task(
                    _request_model(
                        client,
                        url,
                        headers,
                        model,
                        messages,
                        temperature,
                        max_tokens,
                    )
                ): model
                for model in fallbacks
            }
            pending = set(tasks)
            try:
                while pending:
                    remaining = deadline - loop.time()
                    if remaining <= 0:
                        last_error_status = "timeout"
                        break
                    done, pending = await asyncio.wait(
                        pending,
                        timeout=remaining,
                        return_when=asyncio.FIRST_COMPLETED,
                    )
                    if not done:
                        last_error_status = "timeout"
                        break
                    for task in done:
                        content, model_used, status_code = task.result()
                        if content is not None:
                            return content, model_used
                        last_error_status = status_code
                        _mark_cooldown(tasks[task], status_code)
            finally:
                for task in pending:
                    task.cancel()
                if pending:
                    await asyncio.gather(*pending, return_exceptions=True)

    if last_error_status in (402, 429):
        raise LLMError(
            "The AI provider is currently overwhelmed or requires credits. "
            "Please wait a moment and try again."
        )
    if last_error_status == "timeout":
        raise LLMError("The AI provider timed out. Please try again.")
    raise LLMError(f"The AI provider returned an error (HTTP {last_error_status}).")


async def extract_skills_llm(text: str) -> set[str]:
    """Use an LLM to extract technical skills from ``text``.

    Best-effort extraction used to augment the regex-based skill bank. Only runs
    when AI is configured; gracefully returns an empty set on any failure.

    Args:
        text: The résumé or JD text to analyse.

    Returns:
        A set of skill names extracted by the model (lowercased, stripped).
    """
    settings = get_settings()
    if not settings.ai_enabled:
        return set()

    # Truncate to keep the request fast and cheap.
    truncated = text[: settings.LLM_MAX_INPUT_CHARS]
    messages = [
        {
            "role": "system",
            "content": (
                "You are a technical recruiter extracting skills from a document. "
                "Return ONLY a JSON array of technical skill names (programming "
                "languages, frameworks, libraries, databases, cloud platforms, "
                "tools). Be specific. Do not include soft skills or job titles."
            ),
        },
        {
            "role": "user",
            "content": f"Extract all technical skills from this text:\n\n{truncated}",
        },
    ]

    try:
        content, _ = await _openrouter_chat(messages, temperature=0.2)
        # Parse as a JSON array.
        parsed = json.loads(content.strip())
        if not isinstance(parsed, list):
            # Try extracting an array from inside a code fence or object.
            if isinstance(parsed, dict) and "skills" in parsed:
                parsed = parsed["skills"]
            else:
                return set()
        return {str(s).strip().lower() for s in parsed if str(s).strip()}
    except Exception as exc:
        # Best-effort: any failure (timeout, parse error, rate limit) just
        # returns empty rather than breaking the analysis.
        logger.debug("LLM skill extraction failed: %s", exc)
        return set()


_SUGGESTION_CACHE: dict[str, tuple[float, dict]] = {}
_suggestion_cache_lock = threading.Lock()


def _suggestion_cache_key(
    resume_text: str,
    jd_text: str,
    match_score: float,
    matched_skills: list[str],
    missing_skills: list[str],
    model: str,
) -> str:
    raw = json.dumps(
        [
            model,
            round(float(match_score), 2),
            matched_skills,
            missing_skills,
            resume_text,
            jd_text,
        ],
        sort_keys=True,
        default=str,
    )
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


async def generate_suggestions(
    resume_text: str,
    jd_text: str,
    match_score: float,
    matched_skills: list[str],
    missing_skills: list[str],
    model_override: str = "",
    refresh: bool = False,
) -> dict:
    """Call OpenRouter and return normalised AI suggestions.

    Identical requests are served from a short-lived in-memory cache unless
    ``refresh`` is true (the frontend uses that for the Regenerate action).

    Raises:
        LLMError: If AI is not configured, the request fails/times out, or the
            response can't be parsed.
    """
    settings = get_settings()
    chosen_model = model_override.strip() or settings.OPENROUTER_MODEL
    cache_key = _suggestion_cache_key(
        resume_text,
        jd_text,
        match_score,
        matched_skills,
        missing_skills,
        chosen_model,
    )
    now = time.monotonic()
    if not refresh:
        with _suggestion_cache_lock:
            cached = _SUGGESTION_CACHE.get(cache_key)
            if cached and cached[0] > now:
                return json.loads(json.dumps(cached[1]))

    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {
            "role": "user",
            "content": _build_user_prompt(
                resume_text,
                jd_text,
                match_score,
                matched_skills,
                missing_skills,
                settings.LLM_MAX_INPUT_CHARS,
            ),
        },
    ]
    content, final_model = await _openrouter_chat(
        messages,
        temperature=0.4,
        model_override=chosen_model,
        max_tokens=settings.LLM_MAX_TOKENS_SUGGEST,
    )

    try:
        parsed = _parse_json_object(content)
    except json.JSONDecodeError as exc:
        logger.warning("Could not parse LLM JSON: %s", content[:500])
        raise LLMError("The AI response could not be parsed.") from exc

    result = _normalise(parsed)
    result["model"] = final_model

    ttl = settings.SUGGESTION_CACHE_TTL_SECONDS
    if ttl > 0:
        with _suggestion_cache_lock:
            # Opportunistically drop expired entries and bound cache size.
            for key in [k for k, (exp, _) in _SUGGESTION_CACHE.items() if exp <= now]:
                _SUGGESTION_CACHE.pop(key, None)
            while len(_SUGGESTION_CACHE) >= 64:
                _SUGGESTION_CACHE.pop(next(iter(_SUGGESTION_CACHE)))
            _SUGGESTION_CACHE[cache_key] = (
                now + ttl,
                json.loads(json.dumps(result)),
            )
    return result
