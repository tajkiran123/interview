import './Spinner.css';

export default function Spinner({ size = 'md', label = '' }) {
  return (
    <div className="spinner-wrap">
      <div className={`spinner spinner-${size}`} />
      {label && <p className="spinner-label">{label}</p>}
    </div>
  );
}
