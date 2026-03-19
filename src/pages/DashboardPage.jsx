import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Spinner from '../components/Spinner';
import { useApp } from '../context/useApp';
import { getProgress } from '../api';
import './DashboardPage.css';

function MiniBar({ pct, color }) {
  return (
    <div className="mini-bar-track">
      <div className="mini-bar-fill" style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

const DIFFICULTY_COLORS = {
  beginner: '#22d3a5',
  intermediate: '#4f8ef7',
  advanced: '#7c5cfc',
};

const STAT_MARKERS = ['SESS', 'AVG', 'Q&A', 'WEAK'];

export default function DashboardPage() {
  const { user } = useApp();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    getProgress(user.id)
      .then((nextData) => {
        if (!cancelled) {
          setData(nextData);
          setError('');
        }
      })
      .catch((loadError) => {
        if (!cancelled) {
          setError(loadError.message || 'Unable to load your progress right now.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  if (loading) {
    return (
      <div className="page flex justify-center items-center" style={{ minHeight: '60vh' }}>
        <Spinner size="lg" label="Loading your progress..." />
      </div>
    );
  }

  const { sessions = [], weak_topics = [], average_score = 0 } = data || {};
  const stats = [
    { marker: STAT_MARKERS[0], value: sessions.length, label: 'Sessions' },
    { marker: STAT_MARKERS[1], value: average_score.toFixed(1), label: 'Avg Score', color: 'var(--accent)' },
    { marker: STAT_MARKERS[2], value: sessions.reduce((sum, session) => sum + (session.questions || 0), 0), label: 'Questions Answered' },
    { marker: STAT_MARKERS[3], value: weak_topics.length, label: 'Weak Topics', color: 'var(--danger)' },
  ];

  return (
    <div className="page">
      <div className="container dashboard-page animate-fadeInUp">
        <div className="dashboard-header">
          <h1>Your Progress Dashboard</h1>
          <p className="text-secondary">Track your improvement across sessions</p>
        </div>

        {error && (
          <div className="error-banner" role="alert" aria-live="polite">
            {error}
          </div>
        )}

        <div className="stats-row stagger">
          {stats.map((stat) => (
            <div key={stat.label} className="stat-card card">
              <span className="stat-icon" aria-hidden="true">{stat.marker}</span>
              <div>
                <div className="stat-val" style={stat.color ? { color: stat.color } : undefined}>{stat.value}</div>
                <div className="stat-lbl">{stat.label}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="dashboard-grid">
          <div className="card sessions-card">
            <h3 className="mb-16">Recent Sessions</h3>
            {sessions.length === 0 ? (
              <div className="empty-state">
                <p className="text-muted">No sessions yet.</p>
                <Link to="/upload" className="btn btn-primary btn-sm mt-12">Start Practicing</Link>
              </div>
            ) : (
              <div className="sessions-list">
                {sessions.map((session) => (
                  <div key={session.sessionId} className="session-row">
                    <div className="session-row-left">
                      <span
                        className="diff-dot"
                        style={{ background: DIFFICULTY_COLORS[session.difficulty] || 'var(--accent)' }}
                      />
                      <div>
                        <p className="dashboard-topic">{session.topic}</p>
                        <p className="dashboard-meta">{session.date} | {session.difficulty}</p>
                      </div>
                    </div>
                    <div className="session-row-right">
                      <MiniBar pct={(session.avg_score / 10) * 100} color={DIFFICULTY_COLORS[session.difficulty] || 'var(--accent)'} />
                      <span className="dashboard-score">{session.avg_score}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card">
            <h3 className="mb-16">Weak Topics</h3>
            {weak_topics.length === 0 ? (
              <p className="text-muted dashboard-empty-note">No weak topics right now. Great job.</p>
            ) : (
              <div className="weak-list stagger">
                {weak_topics.map((weakTopic) => (
                  <div key={weakTopic.topic} className="weak-row">
                    <div className="flex items-center gap-8">
                      <span className="badge badge-red">Missed {weakTopic.times_failed}</span>
                      <span className="dashboard-topic">{weakTopic.topic}</span>
                    </div>
                    <Link
                      to="/upload"
                      state={{ topic: weakTopic.topic }}
                      className="btn btn-outline btn-sm"
                    >
                      Practice
                    </Link>
                  </div>
                ))}
              </div>
            )}

            <hr className="divider" />
            <Link to="/upload" className="btn btn-primary w-full" id="new-practice-btn">
              Start New Session
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
