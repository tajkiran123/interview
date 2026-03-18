import { useLocation, useNavigate, useParams } from 'react-router-dom';
import './ResultsPage.css';

function ScoreRing({ score }) {
  const pct = score * 10;
  const r = 52; const circ = 2 * Math.PI * r;
  const dash = (pct / 100) * circ;
  const color = score >= 8 ? '#22d3a5' : score >= 5 ? '#4f8ef7' : '#ef4444';
  return (
    <div className="score-ring-wrap">
      <svg viewBox="0 0 120 120" className="score-svg">
        <circle cx="60" cy="60" r={r} className="ring-track" />
        <circle cx="60" cy="60" r={r} className="ring-fill"
          stroke={color}
          strokeDasharray={`${dash} ${circ}`}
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

function BreakdownBar({ label, val, max }) {
  const pct = (val / max) * 100;
  const color = pct >= 75 ? 'var(--success)' : pct >= 45 ? 'var(--accent)' : 'var(--danger)';
  return (
    <div className="breakdown-row">
      <div className="flex justify-between mb-4">
        <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>{label}</span>
        <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{val}/{max}</span>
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
      {present ? '✓' : '✗'} {word}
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
          <button className="btn btn-primary mt-16" onClick={() => navigate('/upload')}>New Session</button>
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
    feedback,                // legacy single string
    actionable_feedback,     // new: array of 3 bullets
    model_answer,
    keywords_present = [],
    keywords_missing = [],
    expected_keywords = [],
    confidence,
  } = result;

  const scoreLabel = score >= 8 ? 'Excellent! 🎉' : score >= 5 ? 'Good effort! 👍' : 'Keep practicing 💪';
  const confidencePct = confidence != null ? Math.round(confidence * 100) : null;
  const interviewTarget = [role, company].filter(Boolean).join(' · ');

  // Merge present/missing from expected if new fields absent
  const allKeywords = expected_keywords.length > 0 ? expected_keywords : (question?.expected_keywords || []);
  const answerLower = (answer || '').toLowerCase();
  const kPresent = keywords_present.length > 0 ? keywords_present : allKeywords.filter(k => answerLower.includes(k.toLowerCase()));
  const kMissing = keywords_missing.length > 0 ? keywords_missing : allKeywords.filter(k => !answerLower.includes(k.toLowerCase()));

  return (
    <div className="page">
      <div className="container results-page animate-fadeInUp">

        {/* ── Header ── */}
        <div className="results-header card">
          <div className="flex items-center justify-between flex-wrap gap-16">
            <div>
              <p className="text-muted mb-4" style={{ fontSize: '0.8rem' }}>
                Question {qNum} Results · {topicLabel}
              </p>
              {interviewTarget && (
                <p className="text-muted mb-8" style={{ fontSize: '0.78rem' }}>
                  Targeting · {interviewTarget}
                </p>
              )}
              <h2 style={{ marginBottom: 6 }}>{scoreLabel}</h2>
              {confidencePct != null && (
                <span className={`badge ${confidencePct >= 75 ? 'badge-green' : confidencePct >= 50 ? 'badge-blue' : 'badge-yellow'}`}>
                  🤖 AI Confidence: {confidencePct}%
                </span>
              )}
            </div>
            <ScoreRing score={score} />
          </div>
        </div>

        {/* ── Score Breakdown ── */}
        <div className="card">
          <h3 className="mb-16">Score Breakdown</h3>
          <div className="breakdown-grid stagger">
            <BreakdownBar label="Correctness" val={breakdown?.correctness ?? 0} max={4} />
            <BreakdownBar label="Completeness" val={breakdown?.completeness ?? 0} max={3} />
            <BreakdownBar label="Communication" val={breakdown?.communication ?? 0} max={3} />
          </div>
        </div>

        {/* ── Keywords analysis ── */}
        {allKeywords.length > 0 && (
          <div className="card keywords-card">
            <h3 className="mb-12">🔑 Keyword Analysis</h3>
            <div className="keywords-grid">
              {kPresent.map(k => <KeywordChip key={k} word={k} present />)}
              {kMissing.map(k => <KeywordChip key={k} word={k} present={false} />)}
            </div>
            <p className="mt-12 text-muted" style={{ fontSize: '0.8rem' }}>
              {kPresent.length}/{allKeywords.length} key terms mentioned
            </p>
          </div>
        )}

        {/* ── Question recap ── */}
        <div className="card">
          <p className="recap-label">Question</p>
          <p style={{ color: 'var(--text-primary)', fontWeight: 600, fontSize: '1rem' }}>
            {question?.question}
          </p>
        </div>

        {/* ── Your Answer ── */}
        <div className="card">
          <p className="recap-label">Your Answer</p>
          <p style={{ fontSize: '0.9rem', whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>{answer}</p>
        </div>

        {/* ── Actionable Feedback ── */}
        <div className="card feedback-card">
          <h3 className="mb-14">🤖 Actionable Feedback</h3>
          {Array.isArray(actionable_feedback) && actionable_feedback.length > 0 ? (
            <ul className="feedback-list">
              {actionable_feedback.map((item, i) => (
                <li key={i} className="feedback-item">
                  <span className="feedback-bullet">{i + 1}</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p style={{ fontSize: '0.95rem', lineHeight: 1.7 }}>{feedback}</p>
          )}
        </div>

        {/* ── Model Answer ── */}
        <div className="card model-answer-card">
          <h3 className="mb-12">✅ Model Answer</h3>
          <p style={{ fontSize: '0.9rem', lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>{model_answer}</p>
        </div>

        {/* ── Context snippets (if stored in result) ── */}
        {question?.context_snippets?.length > 0 && (
          <div className="card context-used-card">
            <h3 className="mb-12">📎 Context Used</h3>
            {question.context_snippets.map((s, i) => (
              <div key={i} className="snippet-item">
                <span className="snippet-source">{s.source}</span>
                <p className="snippet-text">"{s.text}"</p>
              </div>
            ))}
          </div>
        )}

        {/* ── Actions ── */}
        <div className="results-actions">
          <button className="btn btn-outline" onClick={() => navigate('/dashboard')} id="view-dashboard-btn">
            📊 Dashboard
          </button>
          <button className="btn btn-outline" onClick={() => navigate('/upload')} id="new-session-btn">
            🔄 New Session
          </button>
          <button className="btn btn-primary btn-lg" onClick={handleNext} id="next-question-btn">
            Next Question →
          </button>
        </div>
      </div>
    </div>
  );
}
