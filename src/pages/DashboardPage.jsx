import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Spinner from '../components/Spinner';
import { useApp } from '../context/AppContext';
import { getProgress } from '../api';
import './DashboardPage.css';

function MiniBar({ pct, color }) {
  return (
    <div className="mini-bar-track">
      <div className="mini-bar-fill" style={{width:`${pct}%`, background: color}} />
    </div>
  );
}

const diffColor = { beginner: '#22d3a5', intermediate: '#4f8ef7', advanced: '#7c5cfc' };

export default function DashboardPage() {
  const { user } = useApp();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getProgress(user?.id || 'user_local')
      .then(setData)
      .finally(() => setLoading(false));
  }, [user]);

  if (loading) return (
    <div className="page flex justify-center items-center" style={{minHeight:'60vh'}}>
      <Spinner size="lg" label="Loading your progress…" />
    </div>
  );

  const { sessions = [], weak_topics = [], average_score = 0 } = data || {};

  return (
    <div className="page">
      <div className="container dashboard-page animate-fadeInUp">
        <div className="dashboard-header">
          <h1>Your Progress Dashboard</h1>
          <p className="text-secondary">Track your improvement across sessions</p>
        </div>

        {/* Stats row */}
        <div className="stats-row stagger">
          <div className="stat-card card">
            <span className="stat-icon">📅</span>
            <div>
              <div className="stat-val">{sessions.length}</div>
              <div className="stat-lbl">Sessions</div>
            </div>
          </div>
          <div className="stat-card card">
            <span className="stat-icon">⭐</span>
            <div>
              <div className="stat-val" style={{color:'var(--accent)'}}>{average_score.toFixed(1)}</div>
              <div className="stat-lbl">Avg Score</div>
            </div>
          </div>
          <div className="stat-card card">
            <span className="stat-icon">❓</span>
            <div>
              <div className="stat-val">{sessions.reduce((a, s) => a + (s.questions || 0), 0)}</div>
              <div className="stat-lbl">Questions Answered</div>
            </div>
          </div>
          <div className="stat-card card">
            <span className="stat-icon">🎯</span>
            <div>
              <div className="stat-val" style={{color:'var(--danger)'}}>{weak_topics.length}</div>
              <div className="stat-lbl">Weak Topics</div>
            </div>
          </div>
        </div>

        <div className="dashboard-grid">
          {/* Session History */}
          <div className="card sessions-card">
            <h3 className="mb-16">Recent Sessions</h3>
            {sessions.length === 0 ? (
              <div className="empty-state">
                <p className="text-muted">No sessions yet.</p>
                <Link to="/upload" className="btn btn-primary btn-sm mt-12">Start Practicing</Link>
              </div>
            ) : (
              <div className="sessions-list">
                {sessions.map(s => (
                  <div key={s.sessionId} className="session-row">
                    <div className="session-row-left">
                      <span
                        className="diff-dot"
                        style={{background: diffColor[s.difficulty] || 'var(--accent)'}}
                      />
                      <div>
                        <p style={{fontSize:'0.9rem',fontWeight:600,color:'var(--text-primary)'}}>{s.topic}</p>
                        <p style={{fontSize:'0.78rem',color:'var(--text-muted)'}}>{s.date} · {s.difficulty}</p>
                      </div>
                    </div>
                    <div className="session-row-right">
                      <MiniBar pct={(s.avg_score / 10) * 100} color={diffColor[s.difficulty] || 'var(--accent)'} />
                      <span style={{fontSize:'0.85rem',fontWeight:700,color:'var(--text-primary)',marginLeft:8}}>
                        {s.avg_score}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Weak Topics */}
          <div className="card">
            <h3 className="mb-16">Weak Topics</h3>
            {weak_topics.length === 0 ? (
              <p className="text-muted" style={{fontSize:'0.875rem'}}>No weak topics — great job! 🎉</p>
            ) : (
              <div className="weak-list stagger">
                {weak_topics.map(w => (
                  <div key={w.topic} className="weak-row">
                    <div className="flex items-center gap-8">
                      <span className="badge badge-red">✗ {w.times_failed}</span>
                      <span style={{fontSize:'0.9rem',color:'var(--text-primary)'}}>{w.topic}</span>
                    </div>
                    <Link
                      to={`/upload`}
                      state={{ topic: w.topic }}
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
              🚀 Start New Session
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
