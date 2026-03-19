import { useLocation, useNavigate, useParams } from 'react-router-dom';
import './ResultsPage.css';

function ScoreRing({ score }) {
  const pct = score * 10;
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const dash = (pct / 100) * circumference;
  const color = score >= 8 ? '#22d3a5' : score >= 5 ? '#4f8ef7' : '#ef4444';

  return (
    <div className="score-ring-wrap">
      <svg viewBox="0 0 120 120" className="score-svg" aria-hidden="true">
        <circle cx="60" cy="60" r={radius} className="ring-track" />
        <circle
          cx="60"
          cy="60"
          r={radius}
          className="ring-fill"
          stroke={color}
          strokeDasharray={`${dash} ${circumference}`}
          transform="rotate(-90 60 60)"
        />
      </svg>
      <div className="score-inner">
        <span className="score-num" style={{ color }}>{score}</span>
        <span className="score-denom">/10</span>
      </div>
    </div>
  );
}

function BreakdownBar({ label, value, max }) {
  const pct = (value / max) * 100;
  const color = pct >= 75 ? 'var(--success)' : pct >= 45 ? 'var(--accent)' : 'var(--danger)';

  return (
    <div className="breakdown-row">
      <div className="flex justify-between mb-4">
        <span className="results-label">{label}</span>
        <span className="results-value">{value}/{max}</span>
      </div>
      <div className="progress-track">
        <div className="progress-fill" style={{ width: `${pct}%`, background: color }} />
      </div>
    </div>
  );
}

function KeywordChip({ word, present }) {
  return (
    <span className={`keyword-chip ${present ? 'present' : 'missing'}`}>
      {present ? 'IN' : 'OUT'} {word}
    </span>
  );
}

export default function ResultsPage() {
  const { sessionId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const { result, question, answer, qNum = 1, difficulty, topicLabel, role, company } = location.state || {};

  if (!result) {
    return (
      <div className="page flex justify-center items-center" style={{ minHeight: '50vh' }}>
        <div className="text-center">
          <p className="text-muted">No results to display.</p>
          <button className="btn btn-primary mt-16" onClick={() => navigate('/upload')} type="button">New Session</button>
        </div>
      </div>
    );
  }

  const handleNext = () => {
    navigate(`/session/${sessionId}`, {
      state: { difficulty, topicLabel, qNum: qNum + 1, role, company },
    });
  };

  const {
    score,
    breakdown,
    feedback,
    actionable_feedback,
    model_answer,
    keywords_present = [],
    keywords_missing = [],
    expected_keywords = [],
    confidence,
  } = result;

  const scoreLabel = score >= 8 ? 'Excellent work' : score >= 5 ? 'Good effort' : 'Keep practicing';
  const confidencePct = confidence != null ? Math.round(confidence * 100) : null;
  const interviewTarget = [role, company].filter(Boolean).join(' | ');

  const allKeywords = expected_keywords.length > 0 ? expected_keywords : (question?.expected_keywords || []);
  const answerLower = (answer || '').toLowerCase();
  const presentKeywords = keywords_present.length > 0
    ? keywords_present
    : allKeywords.filter((keyword) => answerLower.includes(keyword.toLowerCase()));
  const missingKeywords = keywords_missing.length > 0
    ? keywords_missing
    : allKeywords.filter((keyword) => !answerLower.includes(keyword.toLowerCase()));

  return (
    <div className="page">
      <div className="container results-page animate-fadeInUp">
        <div className="results-header card">
          <div className="results-header-row">
            <div>
              <p className="text-muted results-meta">
                Question {qNum} Results | {topicLabel}
              </p>
              {interviewTarget && (
                <p className="text-muted results-meta">
                  Targeting | {interviewTarget}
                </p>
              )}
              <h2 className="results-title">{scoreLabel}</h2>
              {confidencePct != null && (
                <span className={`badge ${confidencePct >= 75 ? 'badge-green' : confidencePct >= 50 ? 'badge-blue' : 'badge-yellow'}`}>
                  AI Confidence: {confidencePct}%
                </span>
              )}
            </div>
            <ScoreRing score={score} />
          </div>
        </div>

        <div className="card">
          <h3 className="mb-16">Score Breakdown</h3>
          <div className="breakdown-grid stagger">
            <BreakdownBar label="Correctness" value={breakdown?.correctness ?? 0} max={4} />
            <BreakdownBar label="Completeness" value={breakdown?.completeness ?? 0} max={3} />
            <BreakdownBar label="Communication" value={breakdown?.communication ?? 0} max={3} />
          </div>
        </div>

        {allKeywords.length > 0 && (
          <div className="card keywords-card">
            <h3 className="mb-12">Keyword Analysis</h3>
            <div className="keywords-grid">
              {presentKeywords.map((keyword) => <KeywordChip key={keyword} word={keyword} present />)}
              {missingKeywords.map((keyword) => <KeywordChip key={keyword} word={keyword} present={false} />)}
            </div>
            <p className="mt-12 text-muted results-caption">
              {presentKeywords.length}/{allKeywords.length} key terms mentioned
            </p>
          </div>
        )}

        <div className="card">
          <p className="recap-label">Question</p>
          <p className="results-copy results-copy-strong">
            {question?.question}
          </p>
        </div>

        <div className="card">
          <p className="recap-label">Your Answer</p>
          <p className="results-copy">{answer}</p>
        </div>

        <div className="card feedback-card">
          <h3 className="mb-14">Actionable Feedback</h3>
          {Array.isArray(actionable_feedback) && actionable_feedback.length > 0 ? (
            <ul className="feedback-list">
              {actionable_feedback.map((item, index) => (
                <li key={index} className="feedback-item">
                  <span className="feedback-bullet">{index + 1}</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="results-copy">{feedback}</p>
          )}
        </div>

        <div className="card model-answer-card">
          <h3 className="mb-12">Model Answer</h3>
          <p className="results-copy">{model_answer}</p>
        </div>

        {question?.context_snippets?.length > 0 && (
          <div className="card context-used-card">
            <h3 className="mb-12">Context Used</h3>
            {question.context_snippets.map((snippet, index) => (
              <div key={snippet.chunk_id || index} className="snippet-item">
                <span className="snippet-source">{snippet.source}</span>
                <p className="snippet-text">&quot;{snippet.text}&quot;</p>
              </div>
            ))}
          </div>
        )}

        <div className="results-actions">
          <button className="btn btn-outline" onClick={() => navigate('/dashboard')} id="view-dashboard-btn" type="button">
            Dashboard
          </button>
          <button className="btn btn-outline" onClick={() => navigate('/upload')} id="new-session-btn" type="button">
            New Session
          </button>
          <button className="btn btn-primary btn-lg" onClick={handleNext} id="next-question-btn" type="button">
            Next Question
          </button>
        </div>
      </div>
    </div>
  );
}
