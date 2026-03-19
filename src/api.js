import axios from 'axios';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:8000';
const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';
const AUTH_TOKEN_KEY = 'ic_token';
const AUTH_USER_KEY = 'ic_user';
const MOCK_DATA_KEY = 'ic_mock_data_v1';

const API = axios.create({ baseURL: BACKEND_URL, timeout: 30000 });

function safeJsonParse(value) {
  try {
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
}

function getBrowserStorage() {
  if (typeof window === 'undefined') {
    return null;
  }
  return window.localStorage;
}

function dispatchAuthChanged() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('ic-auth-changed'));
  }
}

function createEmptyMockState() {
  return {
    users: {},
    sessions: {},
    discussions: {},
  };
}

function loadMockState() {
  const storage = getBrowserStorage();
  const parsed = safeJsonParse(storage?.getItem(MOCK_DATA_KEY));
  const emptyState = createEmptyMockState();

  if (!parsed || typeof parsed !== 'object') {
    return emptyState;
  }

  return {
    users: parsed.users && typeof parsed.users === 'object' ? parsed.users : emptyState.users,
    sessions: parsed.sessions && typeof parsed.sessions === 'object' ? parsed.sessions : emptyState.sessions,
    discussions: parsed.discussions && typeof parsed.discussions === 'object' ? parsed.discussions : emptyState.discussions,
  };
}

let mockState = loadMockState();

function persistMockState() {
  const storage = getBrowserStorage();
  if (storage) {
    storage.setItem(MOCK_DATA_KEY, JSON.stringify(mockState));
  }
}

export function getStoredAuth() {
  const storage = getBrowserStorage();
  return {
    token: storage?.getItem(AUTH_TOKEN_KEY) || null,
    user: safeJsonParse(storage?.getItem(AUTH_USER_KEY)),
  };
}

export function persistAuth({ token, user }) {
  const storage = getBrowserStorage();
  if (!storage) {
    return;
  }

  if (token) {
    storage.setItem(AUTH_TOKEN_KEY, token);
  } else {
    storage.removeItem(AUTH_TOKEN_KEY);
  }

  if (user) {
    storage.setItem(AUTH_USER_KEY, JSON.stringify(user));
  } else {
    storage.removeItem(AUTH_USER_KEY);
  }

  dispatchAuthChanged();
}

export function clearStoredAuth() {
  const storage = getBrowserStorage();
  if (storage) {
    storage.removeItem(AUTH_TOKEN_KEY);
    storage.removeItem(AUTH_USER_KEY);
  }
  dispatchAuthChanged();
}

function extractApiErrorMessage(error) {
  const detail = error?.response?.data?.detail;
  if (typeof detail === 'string' && detail.trim()) {
    return detail;
  }
  if (Array.isArray(detail) && detail.length > 0) {
    return detail.map((item) => item?.msg).filter(Boolean).join(' ');
  }
  return error?.message || 'Something went wrong.';
}

API.interceptors.request.use((config) => {
  const { token } = getStoredAuth();
  if (token) {
    config.headers = {
      ...config.headers,
      Authorization: `Bearer ${token}`,
    };
  }
  return config;
});

API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      clearStoredAuth();
    }
    error.message = extractApiErrorMessage(error);
    return Promise.reject(error);
  },
);

const sessionStore = mockState.sessions; // { [sessionId]: { topic, difficulty, role, company, fileId, questionCount } }
const discussionStore = mockState.discussions; // { [threadId]: thread }
const authStore = mockState.users; // Mock-only users are stored locally for durable dev sessions.

function saveMockUser(email, value) {
  authStore[email] = value;
  persistMockState();
}

function getMockUser(email) {
  return authStore[email] || null;
}

function saveMockSession(sessionId, value) {
  sessionStore[sessionId] = value;
  persistMockState();
}

function saveMockDiscussion(threadId, value) {
  discussionStore[threadId] = value;
  persistMockState();
}

function buildMockProgress() {
  const practiceSessions = Object.entries(sessionStore)
    .map(([sessionId, session]) => ({ sessionId, ...session }))
    .filter((session) => session.kind !== 'ai-interview' && Array.isArray(session.questionResults));

  const sessions = practiceSessions
    .filter((session) => session.questionResults.length > 0)
    .sort((left, right) => (right.createdAt || '').localeCompare(left.createdAt || ''))
    .map((session) => {
      const totalScore = session.questionResults.reduce((sum, result) => sum + (result.score || 0), 0);
      const avgScore = totalScore / session.questionResults.length;
      return {
        sessionId: session.sessionId,
        date: (session.createdAt || new Date().toISOString()).slice(0, 10),
        topic: session.topic || 'General practice',
        difficulty: session.difficulty || 'beginner',
        avg_score: Number(avgScore.toFixed(1)),
        questions: session.questionResults.length,
      };
    });

  const weakTopicMap = new Map();
  practiceSessions.forEach((session) => {
    session.questionResults.forEach((result) => {
      if ((result.score || 0) < 6) {
        const topic = session.topic || 'General practice';
        weakTopicMap.set(topic, (weakTopicMap.get(topic) || 0) + 1);
      }
    });
  });

  const weak_topics = Array.from(weakTopicMap.entries())
    .sort((left, right) => right[1] - left[1])
    .slice(0, 5)
    .map(([topic, times_failed]) => ({ topic, times_failed }));

  const average_score = sessions.length > 0
    ? Number((sessions.reduce((sum, session) => sum + session.avg_score, 0) / sessions.length).toFixed(1))
    : 0;

  return {
    sessions,
    weak_topics,
    average_score,
  };
}

const TEMPLATES = {
  beginner: [
    (topic, ctx) => ({
      question: `What is ${topic}, and why does it matter ${ctx}? Explain the core idea in simple terms and give a practical example.`,
      keywords: [`definition of ${topic}`, 'example', 'core concept', 'use case'],
      type: 'theoretical',
      time: 90,
    }),
    (topic, ctx) => ({
      question: `Walk me through the main building blocks of ${topic}${ctx}. Which part should a candidate understand first?`,
      keywords: ['components', 'structure', 'responsibility', 'fundamentals'],
      type: 'technical',
      time: 120,
    }),
    (topic, ctx) => ({
      question: `Compare ${topic} with a closely related concept${ctx}. What problem does each solve, and when would you choose one over the other?`,
      keywords: ['comparison', 'trade-offs', 'difference', 'use case'],
      type: 'theoretical',
      time: 120,
    }),
    (topic, ctx) => ({
      question: `Describe the usual workflow for working with ${topic}${ctx}, from setup to validation.`,
      keywords: ['workflow', 'steps', 'process', 'validation'],
      type: 'technical',
      time: 120,
    }),
    (topic, ctx) => ({
      question: `What beginner mistakes do people make with ${topic}${ctx}, and how would you avoid them?`,
      keywords: ['mistakes', 'pitfalls', 'best practices', 'prevention'],
      type: 'technical',
      time: 120,
    }),
    (topic, ctx) => ({
      question: `If you had to explain ${topic} to a teammate joining the project${ctx}, what would you say first?`,
      keywords: ['explanation', 'fundamentals', 'communication', 'example'],
      type: 'behavioral',
      time: 90,
    }),
  ],
  intermediate: [
    (topic, ctx) => ({
      question: `Explain how ${topic} works internally${ctx}. Walk through the mechanism step by step and call out the parts most likely to fail.`,
      keywords: ['internals', 'mechanism', 'implementation', 'failure points'],
      type: 'technical',
      time: 150,
    }),
    (topic, ctx) => ({
      question: `You are implementing ${topic}${ctx}. What edge cases or production pitfalls would you plan for before shipping?`,
      keywords: ['pitfalls', 'edge cases', 'production', 'mitigation'],
      type: 'technical',
      time: 180,
    }),
    (topic, ctx) => ({
      question: `You need to choose between ${topic} and a simpler alternative${ctx}. What trade-offs would drive your decision?`,
      keywords: ['trade-offs', 'decision', 'alternatives', 'criteria'],
      type: 'behavioral',
      time: 180,
    }),
    (topic, ctx) => ({
      question: `How does ${topic} behave under concurrency or high load${ctx}, and what strategies would you use to keep it reliable?`,
      keywords: ['concurrency', 'performance', 'scalability', 'reliability'],
      type: 'technical',
      time: 180,
    }),
    (topic, ctx) => ({
      question: `Describe a realistic feature where ${topic} would be the right tool${ctx}. Why is it a better fit than the obvious fallback?`,
      keywords: ['scenario', 'fit', 'trade-offs', 'justification'],
      type: 'behavioral',
      time: 150,
    }),
    (topic, ctx) => ({
      question: `If a teammate said your ${topic} design was too complex${ctx}, how would you defend or simplify it?`,
      keywords: ['communication', 'trade-offs', 'design review', 'simplification'],
      type: 'behavioral',
      time: 150,
    }),
  ],
  advanced: [
    (topic, ctx) => ({
      question: `Design a production-grade system centered on ${topic}${ctx}. Cover architecture, data flow, scaling limits, and failure recovery.`,
      keywords: ['architecture', 'data flow', 'scalability', 'resilience'],
      type: 'technical',
      time: 300,
    }),
    (topic, ctx) => ({
      question: `What time, space, or operational complexity costs show up when ${topic} is used at scale${ctx}, and which optimizations are actually worth the added complexity?`,
      keywords: ['complexity', 'scale', 'optimization', 'trade-offs'],
      type: 'technical',
      time: 240,
    }),
    (topic, ctx) => ({
      question: `Walk me through debugging a subtle production issue caused by a misuse of ${topic}${ctx}. How would you reproduce it, isolate it, and verify the fix?`,
      keywords: ['debugging', 'production', 'reproduction', 'verification'],
      type: 'technical',
      time: 300,
    }),
    (topic, ctx) => ({
      question: `Compare three serious implementation strategies for ${topic}${ctx}. What would make you reject each one in a real system?`,
      keywords: ['approaches', 'comparison', 'trade-offs', 'selection'],
      type: 'technical',
      time: 300,
    }),
    (topic, ctx) => ({
      question: `How would you test ${topic} comprehensively${ctx}, across unit, integration, and load scenarios? Which failures are hardest to catch early?`,
      keywords: ['testing', 'integration', 'load testing', 'failure modes'],
      type: 'technical',
      time: 240,
    }),
    (topic, ctx) => ({
      question: `If ${topic} became a bottleneck in a system you owned${ctx}, what metrics would you inspect first and how would you decide between optimization and redesign?`,
      keywords: ['metrics', 'bottleneck', 'optimization', 'redesign'],
      type: 'technical',
      time: 240,
    }),
  ],
};

function buildInterviewContext(role, company) {
  const parts = [];
  if (role) parts.push(`role: ${role}`);
  if (company) parts.push(`company: ${company}`);
  return parts.join(', ');
}

function buildInterviewSuffix(role, company) {
  const context = buildInterviewContext(role, company);
  return context ? ` in a ${context} interview` : '';
}

function generateTopicQuestion(topic, difficulty, index, role, company) {
  const pool = TEMPLATES[difficulty] || TEMPLATES.beginner;
  const i = index % pool.length;
  const contextSuffix = buildInterviewSuffix(role, company);
  const template = pool[i](topic, contextSuffix);
  const interviewContext = buildInterviewContext(role, company);

  return {
    questionId: `mock_${Date.now()}_${i}`,
    question: template.question,
    type: template.type,
    difficulty,
    expected_keywords: template.keywords,
    time_limit_seconds: template.time,
    context_snippets: [
      {
        chunk_id: `ctx_${i}`,
        text: `Context grounded in topic: "${topic}". ${interviewContext ? `Interview target: ${interviewContext}. ` : ''}This snippet provides background knowledge relevant to the question.`,
        source: 'knowledge-base',
      },
    ],
    meta: { model: 'mock', fallback_used: false },
  };
}

function mockEvaluate(answerText, questionText, expectedKeywords = []) {
  const answer = answerText.toLowerCase();
  const words = answerText.trim().split(/\s+/).filter(Boolean);
  const wordCount = words.length;

  const present = expectedKeywords.filter((keyword) => answer.includes(keyword.toLowerCase()));
  const missing = expectedKeywords.filter((keyword) => !answer.includes(keyword.toLowerCase()));
  const keywordScore = expectedKeywords.length > 0 ? present.length / expectedKeywords.length : 0.5;
  const lengthScore = Math.min(1, wordCount / 80);

  const correctness = Math.round(keywordScore * 4);
  const completeness = Math.round(lengthScore * 3);
  const communication = wordCount > 30 ? (wordCount > 60 ? 3 : 2) : 1;
  const score = Math.min(10, correctness + completeness + communication);
  const confidence = parseFloat((0.55 + keywordScore * 0.3 + lengthScore * 0.15).toFixed(2));

  const actionable_feedback = [];
  if (correctness < 3) {
    actionable_feedback.push(
      missing.length > 0
        ? `Include key concepts: ${missing.slice(0, 3).join(', ')}. These are central to a strong answer.`
        : 'Deepen your explanation of the core concept. Show that you understand the why, not just the what.',
    );
  } else {
    actionable_feedback.push('Good coverage of core concepts. Your correctness is strong.');
  }

  if (completeness < 2) {
    actionable_feedback.push(`Your answer is too brief at ${wordCount} words. Aim for at least 80 words and add examples or trade-offs.`);
  } else {
    actionable_feedback.push('Good depth. Consider also mentioning failure cases or real-world constraints.');
  }

  if (communication < 2) {
    actionable_feedback.push('Structure your answer more clearly: definition, example, then trade-offs or summary.');
  } else {
    actionable_feedback.push('Clear communication. For a top score, end with a concise summary sentence.');
  }

  return {
    score,
    breakdown: { correctness, completeness, communication },
    model_answer: `A strong answer to "${questionText}" would define the concept clearly, provide a concrete example, discuss trade-offs or edge cases, and mention real-world applicability. Key terms to include: ${expectedKeywords.slice(0, 4).join(', ')}.`,
    expected_keywords: expectedKeywords,
    keywords_present: present,
    keywords_missing: missing,
    actionable_feedback,
    confidence,
  };
}

function createMockMessage(userId, userName, content) {
  return {
    messageId: `msg_${Date.now()}_${Math.random().toString(16).slice(2, 8)}`,
    userId,
    userName,
    content,
    createdAt: new Date().toISOString(),
  };
}

function serializeMockDiscussion(thread, includeMessages = true) {
  const payload = {
    threadId: thread.threadId,
    topic: thread.topic,
    objective: thread.objective,
    createdAt: thread.createdAt,
    updatedAt: thread.updatedAt,
    createdBy: thread.createdBy,
    participants: thread.participants,
    messageCount: thread.messages.length,
  };
  if (includeMessages) {
    payload.messages = thread.messages;
  }
  return payload;
}

function ensureMockParticipant(thread, userId, userName) {
  const existing = thread.participants.find((participant) => participant.userId === userId);
  if (existing) {
    existing.userName = userName;
    return;
  }
  thread.participants.push({
    userId,
    userName,
    joinedAt: new Date().toISOString(),
  });
}

export async function signupUser(payload) {
  if (USE_MOCK) {
    await delay(500);
    const email = payload.email.trim().toLowerCase();
    if (getMockUser(email)) {
      throw new Error('An account with this email already exists.');
    }
    const user = {
      id: `u_${Date.now()}`,
      email,
      name: payload.name.trim(),
      isGuest: false,
    };
    saveMockUser(email, { ...user, password: payload.password });
    const auth = { token: `mock_token_${user.id}`, user };
    persistAuth(auth);
    return auth;
  }

  const { data } = await API.post('/api/auth/signup', payload);
  persistAuth(data);
  return data;
}

export async function loginUser(payload) {
  if (USE_MOCK) {
    await delay(500);
    const email = payload.email.trim().toLowerCase();
    const user = getMockUser(email);
    if (!user || user.password !== payload.password) {
      throw new Error('Invalid email or password.');
    }
    const auth = {
      token: `mock_token_${user.id}`,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        isGuest: false,
      },
    };
    persistAuth(auth);
    return auth;
  }

  const { data } = await API.post('/api/auth/login', payload);
  persistAuth(data);
  return data;
}

export async function continueAsGuest(payload = {}) {
  if (USE_MOCK) {
    await delay(300);
    const suffix = Math.random().toString(16).slice(2, 6).toUpperCase();
    const auth = {
      token: `mock_guest_${Date.now()}`,
      user: {
        id: `guest_${Date.now()}`,
        email: null,
        name: payload.name?.trim() || `Guest ${suffix}`,
        isGuest: true,
      },
    };
    persistAuth(auth);
    return auth;
  }

  const { data } = await API.post('/api/auth/guest', payload);
  persistAuth(data);
  return data;
}

export async function getCurrentUser() {
  if (USE_MOCK) {
    await delay(100);
    const { user } = getStoredAuth();
    if (!user) {
      throw new Error('No active session.');
    }
    return { user };
  }

  const { data } = await API.get('/api/auth/me');
  if (data?.user) {
    persistAuth({ token: getStoredAuth().token, user: data.user });
  }
  return data;
}

export async function uploadPDF(file, userId = 'anon') {
  if (USE_MOCK) {
    await delay(1500);
    return {
      fileId: `file_${Date.now()}`,
      preview: `Extracted text from "${file.name}".\n\nThis document contains material that will be used to generate topic-grounded interview questions. The content has been indexed and chunked for retrieval-augmented generation.`,
      status: 'indexed',
      chunks: 12,
    };
  }
  const form = new FormData();
  form.append('file', file);
  form.append('user_id', userId);
  const { data } = await API.post('/api/upload', form);
  return data;
}

export async function startSession(payload) {
  if (USE_MOCK) {
    await delay(400);
    const sessionId = `sess_${Date.now()}`;
    saveMockSession(sessionId, {
      kind: 'practice',
      createdAt: new Date().toISOString(),
      topic: payload.topic || payload.fileId || 'general software engineering',
      difficulty: payload.difficulty || 'beginner',
      role: payload.role || '',
      company: payload.company || '',
      fileId: payload.fileId || null,
      questionCount: 0,
      questionResults: [],
    });
    return { sessionId, startTime: new Date().toISOString() };
  }
  const { data } = await API.post('/api/start-session', payload);
  return data;
}

export async function getNextQuestion(sessionId, difficulty = 'beginner') {
  if (USE_MOCK) {
    await delay(700);
    const session = sessionStore[sessionId] || {
      topic: 'software engineering',
      difficulty,
      role: '',
      company: '',
      questionCount: 0,
    };
    const diff = difficulty || session.difficulty || 'beginner';
    const question = generateTopicQuestion(session.topic || 'software engineering', diff, session.questionCount || 0, session.role, session.company);
    if (!question.question || !question.questionId) {
      return { error: 'insufficient_context', suggested_actions: ['upload_pdf', 'add_bullets', 'select_subtopic'] };
    }
    if (sessionStore[sessionId]) {
      sessionStore[sessionId].questionCount = (session.questionCount || 0) + 1;
      persistMockState();
    }
    return question;
  }
  const { data } = await API.get(`/api/session/${sessionId}/next-question`, { params: { difficulty } });
  return data;
}

export async function submitAnswer(sessionId, payload) {
  if (USE_MOCK) {
    await delay(1200);
    const result = mockEvaluate(payload.answerText || '', payload.questionText || '', payload.expected_keywords || []);
    if (sessionStore[sessionId]) {
      sessionStore[sessionId].questionResults = [
        ...(sessionStore[sessionId].questionResults || []),
        {
          score: result.score,
          answeredAt: new Date().toISOString(),
        },
      ];
      persistMockState();
    }
    return result;
  }
  const { data } = await API.post(`/api/session/${sessionId}/answer`, payload);
  return data;
}

export async function getProgress(userId) {
  if (USE_MOCK) {
    await delay(500);
    void userId;
    return buildMockProgress();
  }
  const { data } = await API.get(`/api/user/${userId}/progress`);
  return data;
}

export async function startAIInterview(payload) {
  if (USE_MOCK) {
    await delay(500);
    const sessionId = `ai_${Date.now()}`;
    saveMockSession(sessionId, {
      kind: 'ai-interview',
      createdAt: new Date().toISOString(),
      topic: payload.topic || payload.fileId || 'general software engineering',
      difficulty: payload.difficulty || 'intermediate',
      role: payload.role || '',
      company: payload.company || '',
      fileId: payload.fileId || null,
      questionCount: 1,
      totalQuestions: payload.totalQuestions || 3,
    });
    return {
      sessionId,
      totalQuestions: sessionStore[sessionId].totalQuestions,
      questionNumber: 1,
      question: generateTopicQuestion(
        sessionStore[sessionId].topic,
        sessionStore[sessionId].difficulty,
        0,
        sessionStore[sessionId].role,
        sessionStore[sessionId].company,
      ),
    };
  }
  const { data } = await API.post('/api/ai-interview/start', payload);
  return data;
}

export async function answerAIInterview(sessionId, payload) {
  if (USE_MOCK) {
    await delay(900);
    const session = sessionStore[sessionId];
    if (!session) {
      throw new Error('AI interview session not found.');
    }
    if (session.questionCount >= session.totalQuestions) {
      return {
        done: true,
        totalQuestions: session.totalQuestions,
        report: {
          summary: `You handled the ${session.topic} interview with solid effort and clear intent.`,
          strengths: [
            'You stayed engaged through each answer.',
            'You attempted to explain concepts instead of giving one-word replies.',
            'You showed a useful baseline for further practice.',
          ],
          grammatical_mistakes: [
            {
              issue: 'Sentence clarity',
              example: 'Some answers were long and slightly hard to follow.',
              suggestion: 'Break longer thoughts into shorter sentences.',
            },
          ],
          theoretical_mistakes: [
            {
              issue: 'Concept depth',
              question: 'Across the interview',
              guidance: 'Explain why your answer is correct, not just what it is.',
            },
          ],
          encouragement: 'You are building a strong base. With a bit more precision in language and concept depth, your performance will improve quickly.',
          audioUrl: null,
        },
      };
    }
    const question = generateTopicQuestion(
      session.topic,
      session.difficulty,
      session.questionCount,
      session.role,
      session.company,
    );
    session.questionCount += 1;
    persistMockState();
    return {
      done: false,
      questionNumber: session.questionCount,
      totalQuestions: session.totalQuestions,
      question,
    };
  }
  const { data } = await API.post(`/api/ai-interview/${sessionId}/answer`, payload);
  return data;
}

export async function listGroupDiscussions() {
  if (USE_MOCK) {
    await delay(300);
    const threads = Object.values(discussionStore)
      .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
      .map((thread) => serializeMockDiscussion(thread, false));
    return { threads };
  }
  const { data } = await API.get('/api/group-discussions');
  return data;
}

export async function createGroupDiscussion(payload) {
  if (USE_MOCK) {
    await delay(400);
    const threadId = `thread-${Math.random().toString(16).slice(2, 10)}`;
    const createdAt = new Date().toISOString();
    const thread = {
      threadId,
      topic: payload.topic,
      objective: payload.objective || '',
      createdAt,
      updatedAt: createdAt,
      createdBy: { userId: payload.userId, userName: payload.userName },
      participants: [],
      messages: [],
    };
    ensureMockParticipant(thread, payload.userId, payload.userName);
    thread.messages.push(createMockMessage(payload.userId, payload.userName, payload.openingMessage));
    saveMockDiscussion(threadId, thread);
    return serializeMockDiscussion(thread);
  }
  const { data } = await API.post('/api/group-discussions', payload);
  return data;
}

export async function getGroupDiscussion(threadId) {
  if (USE_MOCK) {
    await delay(250);
    const thread = discussionStore[threadId];
    if (!thread) {
      throw new Error('Discussion thread not found.');
    }
    return serializeMockDiscussion(thread);
  }
  const { data } = await API.get(`/api/group-discussions/${threadId}`);
  return data;
}

export async function joinGroupDiscussion(threadId, payload) {
  if (USE_MOCK) {
    await delay(250);
    const thread = discussionStore[threadId];
    if (!thread) {
      throw new Error('Discussion thread not found.');
    }
    ensureMockParticipant(thread, payload.userId, payload.userName);
    thread.updatedAt = new Date().toISOString();
    persistMockState();
    return serializeMockDiscussion(thread);
  }
  const { data } = await API.post(`/api/group-discussions/${threadId}/join`, payload);
  return data;
}

export async function postGroupDiscussionMessage(threadId, payload) {
  if (USE_MOCK) {
    await delay(250);
    const thread = discussionStore[threadId];
    if (!thread) {
      throw new Error('Discussion thread not found.');
    }
    ensureMockParticipant(thread, payload.userId, payload.userName);
    thread.messages.push(createMockMessage(payload.userId, payload.userName, payload.content));
    thread.updatedAt = new Date().toISOString();
    persistMockState();
    return serializeMockDiscussion(thread);
  }
  const { data } = await API.post(`/api/group-discussions/${threadId}/messages`, payload);
  return data;
}

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
