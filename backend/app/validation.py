import re
from typing import Optional

MAX_UPLOAD_SIZE_BYTES = 20 * 1024 * 1024

SHORT_TECH_TERMS = {
    "ai",
    "api",
    "aws",
    "ba",
    "c",
    "c#",
    "c++",
    "css",
    "dbms",
    "dns",
    "ec2",
    "gcp",
    "git",
    "go",
    "gql",
    "gpu",
    "grpc",
    "graphql",
    "html",
    "http",
    "https",
    "hr",
    "i18n",
    "ipv4",
    "ipv6",
    "js",
    "json",
    "jwt",
    "k8s",
    "l10n",
    "ldap",
    "ml",
    "nlp",
    "nosql",
    "oauth",
    "oauth2",
    "oop",
    "os",
    "pm",
    "qa",
    "r",
    "react",
    "rest",
    "s3",
    "sdk",
    "soap",
    "sql",
    "sre",
    "ssh",
    "ssl",
    "tcp",
    "tls",
    "ts",
    "udp",
    "ui",
    "url",
    "urls",
    "ux",
    "vite",
    "vue",
    "web3",
    "xml",
    "yaml",
}

NEUTRAL_TOKENS = {
    "a",
    "an",
    "and",
    "at",
    "by",
    "for",
    "from",
    "in",
    "into",
    "of",
    "on",
    "or",
    "the",
    "to",
    "vs",
    "with",
}

KEYBOARD_ROWS = ("qwertyuiop", "asdfghjkl", "zxcvbnm")
EMAIL_PATTERN = re.compile(r"^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$", re.IGNORECASE)
DISPLAY_NAME_PATTERN = re.compile(r"^[A-Za-z0-9][A-Za-z0-9 .'-]{1,59}$")
IDENTIFIER_PATTERN = re.compile(r"^[A-Za-z0-9_.@-]{2,80}$")
THREAD_ID_PATTERN = re.compile(r"^[a-z0-9-]{6,36}$")
SAFE_FILENAME_PATTERN = re.compile(r"\.pdf$", re.IGNORECASE)
TOKEN_PATTERN = re.compile(r"[A-Za-z0-9+#.&/-]+")
NUMERIC_TOKEN_PATTERN = re.compile(r"^\d+(?:[./-]\d+)*$")
REPEATED_FRAGMENT_PATTERN = re.compile(r"^([a-z]{1,3})\1+$", re.IGNORECASE)
REPEATED_CHARACTER_PATTERN = re.compile(r"(.)\1{3,}", re.IGNORECASE)
SUSPICIOUS_CONSONANT_CLUSTER_PATTERN = re.compile(r"[bcdfghjklmnpqrstvwxyz]{5,}", re.IGNORECASE)


def normalize_text(value: Optional[str]) -> str:
    return re.sub(r"\s+", " ", str(value or "")).strip()


def _letters_only(value: str) -> str:
    return re.sub(r"[^a-z]", "", value.lower())


def _normalize_token(token: str) -> str:
    return re.sub(r"[^A-Za-z0-9+#.&/-]", "", str(token or ""))


def _tokenize_text(value: str) -> list[str]:
    return TOKEN_PATTERN.findall(normalize_text(value))


def _count_vowels(value: str) -> int:
    return len(re.findall(r"[aeiouy]", value))


def _looks_repeated(value: str) -> bool:
    return bool(REPEATED_FRAGMENT_PATTERN.fullmatch(value) or REPEATED_CHARACTER_PATTERN.search(value))


def _is_numeric_token(token: str) -> bool:
    return bool(NUMERIC_TOKEN_PATTERN.fullmatch(_normalize_token(token)))


def _has_too_much_repetition(tokens: list[str]) -> bool:
    normalized_tokens = [_normalize_token(token).lower() for token in tokens if _normalize_token(token)]
    if len(normalized_tokens) < 4:
        return False

    counts: dict[str, int] = {}
    max_count = 0
    for token in normalized_tokens:
        next_count = counts.get(token, 0) + 1
        counts[token] = next_count
        max_count = max(max_count, next_count)

    return (max_count / len(normalized_tokens)) > 0.6


def looks_like_keyboard_mash(value: str) -> bool:
    letters = _letters_only(value)
    if len(letters) < 4:
        return False
    if len(set(letters)) == 1:
        return True
    for index in range(len(letters) - 3):
        sample = letters[index:index + 4]
        for row in KEYBOARD_ROWS:
            if sample in row or sample in row[::-1]:
                return True
    return False


def _is_meaningful_token(token: str) -> bool:
    normalized_token = _normalize_token(token)
    if not normalized_token:
        return False

    lower_token = normalized_token.lower()
    if lower_token in SHORT_TECH_TERMS:
        return True

    letters = _letters_only(normalized_token)
    if not letters or looks_like_keyboard_mash(letters) or _looks_repeated(letters):
        return False

    if SUSPICIOUS_CONSONANT_CLUSTER_PATTERN.search(letters):
        return False

    has_digits = any(char.isdigit() for char in normalized_token)
    vowel_count = _count_vowels(letters)

    if has_digits:
        return len(letters) >= 4 and vowel_count >= 1

    if len(letters) < 3:
        return False

    if len(letters) >= 6 and (vowel_count / len(letters)) < 0.2:
        return False

    return vowel_count >= 1


def _get_content_tokens(text: str) -> list[str]:
    content_tokens = []
    for token in _tokenize_text(text):
        lower_token = _normalize_token(token).lower()
        if not lower_token or lower_token in NEUTRAL_TOKENS or _is_numeric_token(token):
            continue
        content_tokens.append(token)
    return content_tokens


def looks_meaningful_short_text(
    value: str,
    min_length: int = 2,
    max_length: int = 120,
) -> bool:
    text = normalize_text(value)
    if len(text) < min_length or len(text) > max_length:
        return False
    if looks_like_keyboard_mash(text):
        return False

    alnum_chars = sum(char.isalnum() for char in text)
    if alnum_chars == 0 or (alnum_chars / len(text)) < 0.45:
        return False

    content_tokens = _get_content_tokens(text)
    if not content_tokens or _has_too_much_repetition(content_tokens):
        return False

    return all(_is_meaningful_token(token) for token in content_tokens)


def validate_identifier(value: str, field_name: str) -> str:
    normalized = normalize_text(value)
    if not IDENTIFIER_PATTERN.fullmatch(normalized):
        raise ValueError(f"{field_name} must be 2-80 characters and use only letters, numbers, dots, underscores, dashes, or @.")
    return normalized


def validate_display_name(value: str, field_name: str = "Name") -> str:
    normalized = normalize_text(value)
    if (
        not DISPLAY_NAME_PATTERN.fullmatch(normalized)
        or looks_like_keyboard_mash(normalized)
        or _looks_repeated(_letters_only(normalized))
    ):
        raise ValueError(f"{field_name} must be 2-60 characters and look like a real name.")
    return normalized


def validate_email(value: str) -> str:
    normalized = normalize_text(value)
    if len(normalized) > 254 or not EMAIL_PATTERN.fullmatch(normalized):
        raise ValueError("Email must be a valid email address.")
    return normalized.lower()


def validate_password(value: str) -> str:
    if len(value) < 8 or len(value) > 128:
        raise ValueError("Password must be between 8 and 128 characters.")
    if not any(char.isalpha() for char in value) or not any(char.isdigit() for char in value):
        raise ValueError("Password must include at least one letter and one number.")
    return value


def validate_topic_like_text(
    value: str,
    field_name: str,
    min_length: int = 3,
    max_length: int = 120,
) -> str:
    normalized = normalize_text(value)
    if not looks_meaningful_short_text(normalized, min_length=min_length, max_length=max_length):
        raise ValueError(f"{field_name} must contain meaningful text, not random or symbol-only input.")
    return normalized


def validate_optional_topic_like_text(
    value: Optional[str],
    field_name: str,
    min_length: int = 2,
    max_length: int = 120,
) -> Optional[str]:
    normalized = normalize_text(value)
    if not normalized:
        return None
    return validate_topic_like_text(normalized, field_name, min_length=min_length, max_length=max_length)


def validate_long_form_text(
    value: str,
    field_name: str,
    min_words: int = 4,
    min_length: int = 20,
    max_length: int = 3000,
) -> str:
    normalized = normalize_text(value)
    if len(normalized) < min_length or len(normalized) > max_length:
        raise ValueError(f"{field_name} must be between {min_length} and {max_length} characters.")
    if looks_like_keyboard_mash(normalized):
        raise ValueError(f"{field_name} must contain meaningful text, not keyboard mashing.")

    alnum_chars = sum(char.isalnum() for char in normalized)
    if alnum_chars == 0 or (alnum_chars / len(normalized)) < 0.55:
        raise ValueError(f"{field_name} must contain clear text, not mostly symbols.")

    tokens = _tokenize_text(normalized)
    if len(tokens) < min_words:
        raise ValueError(f"{field_name} must include at least {min_words} words.")

    content_tokens = _get_content_tokens(normalized)
    meaningful_tokens = [token for token in content_tokens if _is_meaningful_token(token)]
    minimum_meaningful_tokens = max(2, int(len(content_tokens) * 0.6 + 0.9999))

    if not content_tokens or len(meaningful_tokens) < minimum_meaningful_tokens:
        raise ValueError(f"{field_name} must contain meaningful text, not random input.")

    if _has_too_much_repetition(content_tokens):
        raise ValueError(f"{field_name} must include varied, meaningful content instead of repeated filler.")

    return normalized


def validate_thread_id(value: str) -> str:
    normalized = normalize_text(value).lower()
    if not THREAD_ID_PATTERN.fullmatch(normalized):
        raise ValueError("Thread ID must be 6-36 lowercase letters, numbers, or dashes.")
    return normalized


def validate_pdf_upload(filename: str, content_type: Optional[str], size_bytes: int):
    if not filename or not SAFE_FILENAME_PATTERN.search(filename):
        raise ValueError("Only PDF files are accepted.")
    if size_bytes <= 0:
        raise ValueError("Uploaded file is empty.")
    if size_bytes > MAX_UPLOAD_SIZE_BYTES:
        raise ValueError("PDF files must be 20MB or smaller.")
    if content_type and content_type not in {"application/pdf", "application/octet-stream", "binary/octet-stream"}:
        raise ValueError("Uploaded file must be a valid PDF.")
