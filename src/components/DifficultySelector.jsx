import './DifficultySelector.css';

const LEVELS = [
  { id: 'beginner', label: 'Beginner', icon: '🌱', desc: 'Fundamental concepts & definitions', color: 'green' },
  { id: 'intermediate', label: 'Intermediate', icon: '⚡', desc: 'Applied problems & reasoning', color: 'blue' },
  { id: 'advanced', label: 'Advanced', icon: '🔥', desc: 'Multi-step & case study problems', color: 'purple' },
];

export default function DifficultySelector({ value, onChange }) {
  return (
    <div className="difficulty-grid">
      {LEVELS.map(level => (
        <button
          key={level.id}
          className={`difficulty-card ${level.color} ${value === level.id ? 'active' : ''}`}
          onClick={() => onChange(level.id)}
          type="button"
          id={`difficulty-${level.id}`}
        >
          <span className="diff-icon">{level.icon}</span>
          <div className="diff-body">
            <span className="diff-label">{level.label}</span>
            <span className="diff-desc">{level.desc}</span>
          </div>
          {value === level.id && <span className="diff-check">✓</span>}
        </button>
      ))}
    </div>
  );
}
