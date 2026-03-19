export const MAX_PDF_SIZE_BYTES = 20 * 1024 * 1024;

export const VALIDATION_LIMITS = Object.freeze({
  companyMax: 80,
  displayNameMax: 60,
  displayNameMin: 2,
  emailMax: 254,
  longFormMax: 3000,
  objectiveMax: 200,
  passwordMax: 128,
  passwordMin: 8,
  roleMax: 80,
  threadIdMax: 36,
  topicMax: 120,
});

const SHORT_TECH_TERMS = new Set([
  'ai',
  'api',
  'aws',
  'ba',
  'c',
  'c#',
  'c++',
  'css',
  'dbms',
  'dns',
  'ec2',
  'gcp',
  'git',
  'go',
  'gql',
  'grpc',
  'gpu',
  'graphql',
  'html',
  'http',
  'https',
  'hr',
  'i18n',
  'ipv4',
  'ipv6',
  'js',
  'json',
  'jwt',
  'k8s',
  'ldap',
  'l10n',
  'ml',
  'nlp',
  'nosql',
  'oauth',
  'oauth2',
  'oop',
  'os',
  'pm',
  'qa',
  'r',
  'react',
  'rest',
  's3',
  'sdk',
  'soap',
  'sql',
  'sre',
  'ssh',
  'ssl',
  'tcp',
  'tls',
  'ts',
  'udp',
  'ui',
  'url',
  'urls',
  'ux',
  'vite',
  'vue',
  'web3',
  'xml',
  'yaml',
]);

const NEUTRAL_TOKENS = new Set([
  'a',
  'an',
  'and',
  'at',
  'by',
  'for',
  'from',
  'in',
  'into',
  'of',
  'on',
  'or',
  'the',
  'to',
  'vs',
  'with',
]);

const KEYBOARD_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
const EMAIL_PATTERN = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;
const NAME_PATTERN = /^[A-Za-z0-9][A-Za-z0-9 .'-]{1,59}$/;
const THREAD_ID_PATTERN = /^[a-z0-9-]{6,36}$/;
const TOKEN_PATTERN = /[A-Za-z0-9+#.&/-]+/g;
const NUMERIC_TOKEN_PATTERN = /^\d+(?:[./-]\d+)*$/;
const REPEATED_FRAGMENT_PATTERN = /^([a-z]{1,3})\1+$/i;
const REPEATED_CHARACTER_PATTERN = /(.)\1{3,}/i;
const SUSPICIOUS_CONSONANT_CLUSTER_PATTERN = /[bcdfghjklmnpqrstvwxyz]{5,}/i;

export function normalizeText(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim();
}

function lettersOnly(value) {
  return normalizeText(value).toLowerCase().replace(/[^a-z]/g, '');
}

function tokenizeText(value) {
  return normalizeText(value).match(TOKEN_PATTERN) || [];
}

function normalizeToken(token) {
  return String(token ?? '').replace(/[^A-Za-z0-9+#.&/-]/g, '');
}

function isNumericToken(token) {
  return NUMERIC_TOKEN_PATTERN.test(normalizeToken(token));
}

function countVowels(value) {
  return (value.match(/[aeiouy]/g) || []).length;
}

function looksRepeated(value) {
  return REPEATED_FRAGMENT_PATTERN.test(value) || REPEATED_CHARACTER_PATTERN.test(value);
}

function hasTooMuchRepetition(tokens) {
  const normalizedTokens = tokens
    .map((token) => normalizeToken(token).toLowerCase())
    .filter(Boolean);

  if (normalizedTokens.length < 4) {
    return false;
  }

  const counts = new Map();
  let maxCount = 0;

  normalizedTokens.forEach((token) => {
    const nextCount = (counts.get(token) || 0) + 1;
    counts.set(token, nextCount);
    maxCount = Math.max(maxCount, nextCount);
  });

  return maxCount / normalizedTokens.length > 0.6;
}

function isMeaningfulToken(token) {
  const normalizedToken = normalizeToken(token);
  if (!normalizedToken) {
    return false;
  }

  const lowerToken = normalizedToken.toLowerCase();
  if (SHORT_TECH_TERMS.has(lowerToken)) {
    return true;
  }

  const letters = lettersOnly(normalizedToken);
  if (!letters || looksLikeKeyboardMash(letters) || looksRepeated(letters)) {
    return false;
  }

  if (SUSPICIOUS_CONSONANT_CLUSTER_PATTERN.test(letters)) {
    return false;
  }

  const hasDigits = /\d/.test(normalizedToken);
  const vowelCount = countVowels(letters);

  if (hasDigits) {
    return letters.length >= 4 && vowelCount >= 1;
  }

  if (letters.length < 3) {
    return false;
  }

  if (letters.length >= 6 && (vowelCount / letters.length) < 0.2) {
    return false;
  }

  return vowelCount >= 1;
}

function getContentTokens(text) {
  return tokenizeText(text).filter((token) => {
    const lowerToken = normalizeToken(token).toLowerCase();
    return lowerToken && !NEUTRAL_TOKENS.has(lowerToken) && !isNumericToken(token);
  });
}

function looksLikeKeyboardMash(value) {
  const letters = lettersOnly(value);
  if (letters.length < 4) return false;
  if (new Set(letters).size === 1) return true;

  for (let index = 0; index <= letters.length - 4; index += 1) {
    const sample = letters.slice(index, index + 4);
    if (KEYBOARD_ROWS.some((row) => row.includes(sample) || row.split('').reverse().join('').includes(sample))) {
      return true;
    }
  }

  return false;
}

function looksMeaningfulShortText(value, minLength = 2, maxLength = 120) {
  const text = normalizeText(value);
  if (text.length < minLength || text.length > maxLength) return false;
  if (looksLikeKeyboardMash(text)) return false;

  const alnumChars = Array.from(text).filter((char) => /[A-Za-z0-9]/.test(char)).length;
  if (!alnumChars || (alnumChars / text.length) < 0.45) return false;

  const contentTokens = getContentTokens(text);
  if (!contentTokens.length || hasTooMuchRepetition(contentTokens)) {
    return false;
  }

  return contentTokens.every((token) => isMeaningfulToken(token));
}

export function collectErrors(entries) {
  return Object.fromEntries(Object.entries(entries).filter(([, value]) => Boolean(value)));
}

export function validateDisplayName(value, fieldLabel = 'Name') {
  const text = normalizeText(value);
  if (!NAME_PATTERN.test(text) || looksLikeKeyboardMash(text) || looksRepeated(lettersOnly(text))) {
    return `${fieldLabel} must be 2-60 characters and look like a real name.`;
  }
  return '';
}

export function validateEmail(value) {
  const text = normalizeText(value);
  if (!EMAIL_PATTERN.test(text) || text.length > VALIDATION_LIMITS.emailMax) {
    return 'Enter a valid email address.';
  }
  return '';
}

export function validatePassword(value) {
  if (value.length < VALIDATION_LIMITS.passwordMin || value.length > VALIDATION_LIMITS.passwordMax) {
    return `Password must be between ${VALIDATION_LIMITS.passwordMin} and ${VALIDATION_LIMITS.passwordMax} characters.`;
  }
  if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) {
    return 'Password must include at least one letter and one number.';
  }
  return '';
}

export function validateRequiredShortText(value, fieldLabel, minLength = 3, maxLength = VALIDATION_LIMITS.topicMax) {
  const text = normalizeText(value);
  if (!looksMeaningfulShortText(text, minLength, maxLength)) {
    return `${fieldLabel} must contain meaningful text, not random or symbol-only input.`;
  }
  return '';
}

export function validateOptionalShortText(value, fieldLabel, minLength = 2, maxLength = VALIDATION_LIMITS.topicMax) {
  const text = normalizeText(value);
  if (!text) return '';
  return validateRequiredShortText(text, fieldLabel, minLength, maxLength);
}

export function validateLongFormText(value, fieldLabel, { minWords = 4, minLength = 20, maxLength = VALIDATION_LIMITS.longFormMax } = {}) {
  const text = normalizeText(value);
  if (text.length < minLength || text.length > maxLength) {
    return `${fieldLabel} must be between ${minLength} and ${maxLength} characters.`;
  }
  if (looksLikeKeyboardMash(text)) {
    return `${fieldLabel} must contain meaningful text, not keyboard mashing.`;
  }

  const alnumChars = Array.from(text).filter((char) => /[A-Za-z0-9]/.test(char)).length;
  if (!alnumChars || (alnumChars / text.length) < 0.55) {
    return `${fieldLabel} must contain clear text, not mostly symbols.`;
  }

  const tokens = tokenizeText(text);
  if (tokens.length < minWords) {
    return `${fieldLabel} must include at least ${minWords} words.`;
  }

  const contentTokens = getContentTokens(text);
  const meaningfulTokens = contentTokens.filter((token) => isMeaningfulToken(token));
  const minimumMeaningfulTokens = Math.max(2, Math.ceil(contentTokens.length * 0.6));

  if (!contentTokens.length || meaningfulTokens.length < minimumMeaningfulTokens) {
    return `${fieldLabel} must contain meaningful text, not random input.`;
  }

  if (hasTooMuchRepetition(contentTokens)) {
    return `${fieldLabel} must include varied, meaningful content instead of repeated filler.`;
  }

  return '';
}

export function validateThreadId(value) {
  const text = normalizeText(value).toLowerCase();
  if (!THREAD_ID_PATTERN.test(text)) {
    return 'Thread ID must be 6-36 lowercase letters, numbers, or dashes.';
  }
  return '';
}

export function validatePdfFile(file) {
  if (!file) {
    return 'Please upload a PDF file.';
  }

  const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name || '');
  if (!isPdf) {
    return 'Only PDF files are supported.';
  }

  if (file.size <= 0) {
    return 'The selected PDF is empty.';
  }

  if (file.size > MAX_PDF_SIZE_BYTES) {
    return 'PDF files must be 20MB or smaller.';
  }

  return '';
}
