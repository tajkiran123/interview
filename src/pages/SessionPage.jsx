import { useState, useEffect, useCallback } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import Timer from '../components/Timer';
import Spinner from '../components/Spinner';
import { useApp } from '../context/AppContext';
import { getNextQuestion, submitAnswer } from '../api';
import './SessionPage.css';

export default function SessionPage() {
  const { sessionId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { addToHistory } = useApp();

  const difficulty = location.state?.difficulty || 'beginner';
  const topicLabel = location.state?.topicLabel || 'Interview Session';
  const role = location.state?.role || '';
  const company = location.state?.company || '';
  const interviewTarget = [role, company].filter(Boolean).join(' · ');

  const [question, setQuestion] = useState(null);
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [timerRunning, setTimerRunning] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [showContext, setShowContext] = useState(false);
  const [qNum, setQNum] = useState(location.state?.qNum || 1);
  const [error, setError] = useState(null);
  const [insufficientContext, setInsufficientContext] = useState(false);

  const fetchQuestion = useCallback(async () => {
    setLoading(true);
    setAnswer('');
    setShowHint(false);
    setShowContext(false);
    setError(null);
    setInsufficientContext(false);
    try {
      const q = await getNextQuestion(sessionId, difficulty);
      if (q.error === 'insufficient_context') {
        setInsufficientContext(true);
        setQuestion(null);
      } else {
        setQuestion(q);
        setTimerRunning(true);
      }
    } catch (e) {
      setError('Failed to load question. ' + (e.message || ''));
    } finally { setLoading(false); }
  }, [sessionId, difficulty]);

  useEffect(() => { fetchQuestion(); }, [fetchQuestion]);

  const handleSubmit = async () => {
    if (!answer.trim()) return;
    setTimerRunning(false);
    setSubmitting(true);
    try {
      const result = await submitAnswer(sessionId, {
        questionId: question.questionId,
        questionText: question.question,
        answerText: answer,
        expected_keywords: question.expected_keywords,
      });
      addToHistory({ question, answer, result, qNum });
      navigate(`/results/${sessionId}`, {
        state: { result, question, answer, qNum, difficulty, topicLabel, role, company },
      });
    } catch (e) {
      setError('Submission failed. ' + (e.message || ''));
      setSubmitting(false);
    }
  };

  const handleExpire = useCallback(() => {
    setTimerRunning(false);
    if (answer.trim()) {
      handleSubmit();
    } else {
      setError("Time's up! Please type your answer and submit.");
    }
  }, [answer]);

  const wordCount = answer.trim().split(/\s+/).filter(Boolean).length;
  const typeLabel = { technical: '⚙️ Technical', behavioral: '🧠 Behavioral', theoretical: '📖 Theoretical', coding: '💻 Coding' };

  // ── Loading ──
  if (loading) return (
    <div className="page flex justify-center items-center" style={{ minHeight: '60vh' }}>
      <Spinner size="lg" label="Generating your question…" />
    </div>
  );

  // ── Insufficient context UI ──
  if (insufficientContext) return (
    <div className="page">
      <div className="container session-page animate-fadeInUp">
        <div className="card insufficient-card">
          <span className="insuf-icon">🔍</span>
          <h2>Not enough context</h2>
          <p className="mt-8">
            We couldn't find enough material to generate a question grounded in your topic.
            Please try one of the options below.
          </p>
          <div className="insuf-actions mt-24">
            <button className="btn btn-outline" onClick={() => navigate('/upload')} id="upload-pdf-btn">
              📄 Upload a PDF
            </button>
            <button className="btn btn-outline" onClick={() => navigate('/upload')} id="change-topic-btn">
              ✏️ Change Topic
            </button>
            <button className="btn btn-primary" onClick={fetchQuestion} id="retry-btn">
              🔄 Retry
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="page">
      <div className="container session-page animate-fadeInUp">

        {/* ── Session header ── */}
        <div className="session-header card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-muted mb-4" style={{ fontSize: '0.8rem' }}>
                Session · {topicLabel}
              </p>
              {interviewTarget && (
                <p className="text-muted mb-8" style={{ fontSize: '0.78rem' }}>
                  Targeting · {interviewTarget}
                </p>
              )}
              <div className="flex items-center gap-8">
                <span className="badge badge-blue">
                  {difficulty.charAt(0).toUpperCase() + difficulty.slice(1)}
                </span>
                {question && (
                  <span className="badge badge-purple">
                    {typeLabel[question.type] || question.type}
                  </span>
                )}
                <span className="text-muted" style={{ fontSize: '0.82rem' }}>Q{qNum}</span>
                {question?.meta?.model && (
                  <span className="badge badge-yellow" style={{ fontSize: '0.68rem' }}>
                    {question.meta.model}
                  </span>
                )}
              </div>
            </div>
            {question && (
              <Timer
                key={question.questionId}
                seconds={question.time_limit_seconds || 120}
                running={timerRunning}
                onExpire={handleExpire}
              />
            )}
          </div>
        </div>

        {/* ── Question card ── */}
        {question && (
          <div className="card question-card">
            <div className="q-label">Question {qNum}</div>
            <h2 className="question-text">{question.question}</h2>

            {/* Hint (keywords) */}
            <div className="hint-row">
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => setShowHint(h => !h)}
                id="hint-btn"
              >
                {showHint ? '🙈 Hide Hint' : '💡 Show Hint'}
              </button>
              {question.context_snippets?.length > 0 && (
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => setShowContext(c => !c)}
                  id="context-btn"
                >
                  {showContext ? '📂 Hide Context' : '📎 Show Context'}
                </button>
              )}
            </div>

            {showHint && (
              <div className="keywords-wrap animate-fadeIn mt-8">
                <span className="text-muted" style={{ fontSize: '0.8rem' }}>Keywords to cover: </span>
                {question.expected_keywords?.map(k => (
                  <span key={k} className="badge badge-yellow" style={{ fontSize: '0.72rem' }}>{k}</span>
                ))}
              </div>
            )}

            {/* Context snippets */}
            {showContext && question.context_snippets?.length > 0 && (
              <div className="context-snippets animate-fadeIn mt-12">
                <p className="snippet-header">📎 Retrieved Context</p>
                {question.context_snippets.map((s, i) => (
                  <div key={s.chunk_id || i} className="snippet-item">
                    <span className="snippet-source">{s.source}</span>
                    <p className="snippet-text">"{s.text}"</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── Answer input ── */}
        <div className="card">
          <label className="upload-label" htmlFor="answer-input">Your Answer</label>
          <textarea
            id="answer-input"
            className="input mt-8"
            placeholder="Type your answer here… Cover the core concept, give a concrete example, and discuss trade-offs or edge cases."
            value={answer}
            onChange={e => setAnswer(e.target.value)}
            style={{ minHeight: '180px' }}
            disabled={submitting}
          />
          <div className="flex items-center justify-between mt-12">
            <span
              className={`word-count ${wordCount >= 80 ? 'text-success' : wordCount >= 40 ? 'text-warning' : 'text-muted'}`}
            >
              {wordCount} / 80 words recommended
            </span>
            <div className="flex gap-8">
              <button
                className="btn btn-outline btn-sm"
                onClick={() => { setQNum(n => n + 1); fetchQuestion(); }}
                disabled={submitting || loading}
                id="skip-btn"
              >
                Skip →
              </button>
              <button
                className="btn btn-primary"
                onClick={handleSubmit}
                disabled={submitting || !answer.trim()}
                id="submit-answer-btn"
              >
                {submitting
                  ? <><Spinner size="sm" />&nbsp;Evaluating…</>
                  : '✓ Submit Answer'}
              </button>
            </div>
          </div>

          {/* Answer progress bar */}
          {wordCount > 0 && (
            <div className="progress-track mt-8" style={{ height: '4px' }}>
              <div
                className="progress-fill"
                style={{
                  width: `${Math.min(100, (wordCount / 80) * 100)}%`,
                  background: wordCount >= 80 ? 'var(--success)' : wordCount >= 40 ? 'var(--warning)' : 'var(--accent)',
                }}
              />
            </div>
          )}
        </div>

        {error && <div className="error-banner">⚠ {error}</div>}
      </div>
    </div>
  );
}
