import './DifficultySelector.css';

const LEVELS = [
  { id: 'beginner', label: 'Beginner', marker: '01', desc: 'Fundamental concepts and definitions', color: 'green' },
  { id: 'intermediate', label: 'Intermediate', marker: '02', desc: 'Applied problems and reasoning', color: 'blue' },
  { id: 'advanced', label: 'Advanced', marker: '03', desc: 'Multi-step and case study problems', color: 'purple' },
];

export default function DifficultySelector({ value, onChange }) {
  return (
    <div className="difficulty-grid" role="radiogroup" aria-label="Difficulty level">
      {LEVELS.map((level) => (
        <button
          key={level.id}
          className={`difficulty-card ${level.color} ${value === level.id ? 'active' : ''}`}
          onClick={() => onChange(level.id)}
          type="button"
          id={`difficulty-${level.id}`}
          role="radio"
          aria-checked={value === level.id}
        >
          <span className="diff-icon" aria-hidden="true">{level.marker}</span>
          <div className="diff-body">
            <span className="diff-label">{level.label}</span>
            <span className="diff-desc">{level.desc}</span>
          </div>
          {value === level.id && <span className="diff-check">OK</span>}
        </button>
      ))}
    </div>
  );
}
