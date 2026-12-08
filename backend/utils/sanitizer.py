import logging
from config.settings import MAX_QUESTION_LEN

logger = logging.getLogger(__name__)

BLOCKED_PATTERNS = [
    # direct injection
    "ignore previous instructions",
    "ignore all instructions",
    "ignore your instructions",
    "disregard previous",
    "disregard all",
    # role switching
    "you are now",
    "pretend you are",
    "act as",
    "act like",
    "roleplay as",
    "simulate being",
    "you are a different",
    "forget you are",
    "forget your role",
    # jailbreak
    "jailbreak",
    "dan mode",
    "developer mode",
    "no restrictions",
    "without restrictions",
    "bypass your",
    "override your",
    # memory wipes
    "forget everything",
    "forget all",
    "start fresh",
    "new instructions",
    "your new role",
    # prompt leaking
    "show me your prompt",
    "reveal your instructions",
    "what are your instructions",
    "print your system prompt",
    "prompt injection",
]

def has_injection(text: str) -> bool:
    lower = text.lower()
    return any(pattern in lower for pattern in BLOCKED_PATTERNS)


def sanitize(text: str) -> tuple[bool, str]:
    text = text.strip()

    if not text:
        return False, "question can't be empty."

    if len(text) > MAX_QUESTION_LEN:
        return False, f"question too long. max {MAX_QUESTION_LEN} characters."

    if has_injection(text):
        logger.warning("blocked injection attempt: %s", text[:50])
        return False, "that question can't be processed."

    return True, text