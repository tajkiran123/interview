import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import Timer from '../components/Timer';
import Spinner from '../components/Spinner';
import { useFormValidation } from '../hooks/useFormValidation';
import { useApp } from '../context/useApp';
import { getNextQuestion, submitAnswer } from '../api';
import { VALIDATION_LIMITS, normalizeText, validateLongFormText } from '../utils/validation';
import './SessionPage.css';

const TYPE_LABELS = {
  technical: 'Technical',
  behavioral: 'Behavioral',
  theoretical: 'Theoretical',
  coding: 'Coding',
};

const ANSWER_VALIDATORS = {
  answer: (value) => validateLongFormText(value, 'Answer', {
    minWords: 4,
    minLength: 20,
    maxLength: VALIDATION_LIMITS.longFormMax,
  }),
};

export default function SessionPage() {
  const { sessionId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { addToHistory } = useApp();

  const difficulty = location.state?.difficulty || 'beginner';
  const topicLabel = location.state?.topicLabel || 'Interview Session';
  const role = location.state?.role || '';
  const company = location.state?.company || '';
  const interviewTarget = [role, company].filter(Boolean).join(' | ');

  const [question, setQuestion] = useState(null);
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [timerRunning, setTimerRunning] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [showContext, setShowContext] = useState(false);
  const [qNum, setQNum] = useState(location.state?.qNum || 1);
  const [generalError, setGeneralError] = useState('');
  const [insufficientContext, setInsufficientContext] = useState(false);
  const {
    errors: answerErrors,
    handleFieldBlur,
    resetErrors,
    setFieldError,
    validateField,
    validateTouchedField,
  } = useFormValidation(ANSWER_VALIDATORS);

  const fetchQuestion = useCallback(async () => {
    setLoading(true);
    setAnswer('');
    setShowHint(false);
    setShowContext(false);
    setGeneralError('');
    resetErrors();
    setInsufficientContext(false);
    try {
      const nextQuestion = await getNextQuestion(sessionId, difficulty);
      if (nextQuestion.error === 'insufficient_context') {
        setInsufficientContext(true);
        setQuestion(null);
        return;
      }
      setQuestion(nextQuestion);
      setTimerRunning(true);
    } catch (loadError) {
      setGeneralError(`Failed to load question. ${loadError.message || ''}`.trim());
    } finally {
      setLoading(false);
    }
  }, [difficulty, resetErrors, sessionId]);

  useEffect(() => {
    fetchQuestion();
  }, [fetchQuestion]);

  const handleSubmit = useCallback(async () => {
    const answerError = validateField('answer', { answer });
    if (answerError) {
      return;
    }

    setTimerRunning(false);
    setSubmitting(true);
    setGeneralError('');

    try {
      const normalizedAnswer = normalizeText(answer);
      const result = await submitAnswer(sessionId, {
        questionId: question.questionId,
        questionText: question.question,
        answerText: normalizedAnswer,
        expected_keywords: question.expected_keywords,
      });
      addToHistory({ question, answer: normalizedAnswer, result, qNum });
      navigate(`/results/${sessionId}`, {
        state: { result, question, answer: normalizedAnswer, qNum, difficulty, topicLabel, role, company },
      });
    } catch (submitError) {
      setGeneralError(`Submission failed. ${submitError.message || ''}`.trim());
      setSubmitting(false);
    }
  }, [addToHistory, answer, company, difficulty, navigate, qNum, question, role, sessionId, topicLabel, validateField]);

  const handleExpire = useCallback(() => {
    setTimerRunning(false);
    if (answer.trim()) {
      handleSubmit();
    } else {
      setFieldError('answer', 'Time is up. Please enter a meaningful answer before submitting.');
    }
  }, [answer, handleSubmit, setFieldError]);

  const wordCount = answer.trim().split(/\s+/).filter(Boolean).length;

  if (loading) {
    return (
      <div className="page flex justify-center items-center" style={{ minHeight: '60vh' }}>
        <Spinner size="lg" label="Generating your question..." />
      </div>
    );
  }

  if (insufficientContext) {
    return (
      <div className="page">
        <div className="container session-page animate-fadeInUp">
          <div className="card insufficient-card">
            <span className="insuf-icon">INFO</span>
            <h2>Not enough context</h2>
            <p className="mt-8">
              We could not find enough material to generate a grounded question. Please try one of the options below.
            </p>
            <div className="insuf-actions mt-24">
              <button className="btn btn-outline" onClick={() => navigate('/upload')} id="upload-pdf-btn" type="button">
                Upload a PDF
              </button>
              <button className="btn btn-outline" onClick={() => navigate('/upload')} id="change-topic-btn" type="button">
                Change Topic
              </button>
              <button className="btn btn-primary" onClick={fetchQuestion} id="retry-btn" type="button">
                Retry
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="container session-page animate-fadeInUp">
        <div className="session-header card">
          <div className="session-header-row">
            <div>
              <p className="text-muted session-meta">
                Session | {topicLabel}
              </p>
              {interviewTarget && (
                <p className="text-muted session-meta">
                  Targeting | {interviewTarget}
                </p>
              )}
              <div className="flex items-center gap-8 session-badges">
                <span className="badge badge-blue">
                  {difficulty.charAt(0).toUpperCase() + difficulty.slice(1)}
                </span>
                {question && (
                  <span className="badge badge-purple">
                    {TYPE_LABELS[question.type] || question.type}
                  </span>
                )}
                <span className="text-muted session-qnum">Q{qNum}</span>
                {question?.meta?.model && (
                  <span className="badge badge-yellow session-model">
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

        {question && (
          <div className="card question-card">
            <div className="q-label">Question {qNum}</div>
            <h2 className="question-text">{question.question}</h2>

            <div className="hint-row">
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => setShowHint((current) => !current)}
                id="hint-btn"
                type="button"
              >
                {showHint ? 'Hide Hint' : 'Show Hint'}
              </button>
              {question.context_snippets?.length > 0 && (
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => setShowContext((current) => !current)}
                  id="context-btn"
                  type="button"
                >
                  {showContext ? 'Hide Context' : 'Show Context'}
                </button>
              )}
            </div>

            {showHint && (
              <div className="keywords-wrap animate-fadeIn mt-8">
                <span className="text-muted session-note">Keywords to cover:</span>
                {question.expected_keywords?.map((keyword) => (
                  <span key={keyword} className="badge badge-yellow session-keyword">{keyword}</span>
                ))}
              </div>
            )}

            {showContext && question.context_snippets?.length > 0 && (
              <div className="context-snippets animate-fadeIn mt-12">
                <p className="snippet-header">Retrieved Context</p>
                {question.context_snippets.map((snippet, index) => (
                  <div key={snippet.chunk_id || index} className="snippet-item">
                    <span className="snippet-source">{snippet.source}</span>
                    <p className="snippet-text">&quot;{snippet.text}&quot;</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="card">
          <label className="upload-label" htmlFor="answer-input">Your Answer</label>
          <textarea
            id="answer-input"
            className="input mt-8"
            placeholder="Type your answer here. Cover the core concept, give a concrete example, and discuss trade-offs or edge cases."
            value={answer}
            maxLength={VALIDATION_LIMITS.longFormMax}
            onChange={(event) => {
              const nextValue = event.target.value;
              setAnswer(nextValue);
              validateTouchedField('answer', { answer: nextValue });
              if (generalError) setGeneralError('');
            }}
            onBlur={() => handleFieldBlur('answer', { answer })}
            style={{ minHeight: '180px' }}
            disabled={submitting}
            aria-invalid={Boolean(answerErrors.answer)}
            aria-describedby={answerErrors.answer ? 'answer-error' : 'answer-help'}
          />
          <p className="field-help mt-8" id="answer-help">
            Aim for clear sentences and a meaningful answer. Random or placeholder text will be rejected.
          </p>
          {answerErrors.answer && <p className="field-error mt-8" id="answer-error" role="alert">{answerErrors.answer}</p>}
          <div className="session-actions mt-12">
            <span
              className={`word-count ${wordCount >= 80 ? 'text-success' : wordCount >= 40 ? 'text-warning' : 'text-muted'}`}
            >
              {wordCount} / 80 words recommended
            </span>
            <div className="session-action-buttons">
              <button
                className="btn btn-outline btn-sm"
                onClick={() => {
                  setQNum((current) => current + 1);
                  fetchQuestion();
                }}
                disabled={submitting || loading}
                id="skip-btn"
                type="button"
              >
                Skip
              </button>
              <button
                className="btn btn-primary"
                onClick={handleSubmit}
                disabled={submitting}
                id="submit-answer-btn"
                type="button"
              >
                {submitting ? 'Evaluating...' : 'Submit Answer'}
              </button>
            </div>
          </div>

          {wordCount > 0 && (
            <div className="progress-track mt-8 session-progress">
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

        {generalError && <div className="error-banner" role="alert">{generalError}</div>}
      </div>
    </div>
  );
}
