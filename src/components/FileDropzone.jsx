import { useCallback, useState } from 'react';
import './FileDropzone.css';

export default function FileDropzone({ onFile, accept = '.pdf', label = 'Drop your PDF here' }) {
  const [dragOver, setDragOver] = useState(false);
  const [file, setFile] = useState(null);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragOver(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped) { setFile(dropped); onFile(dropped); }
  }, [onFile]);

  const handleChange = useCallback((e) => {
    const selected = e.target.files[0];
    if (selected) { setFile(selected); onFile(selected); }
  }, [onFile]);

  return (
    <label
      className={`dropzone ${dragOver ? 'dragover' : ''} ${file ? 'has-file' : ''}`}
      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
    >
      <input type="file" accept={accept} onChange={handleChange} className="dropzone-input" id="pdf-upload" />
      <div className="dropzone-content">
        {file ? (
          <>
            <span className="dropzone-icon success">✓</span>
            <p className="dropzone-filename">{file.name}</p>
            <p className="dropzone-hint text-muted">{(file.size / 1024 / 1024).toFixed(2)} MB · Click to change</p>
          </>
        ) : (
          <>
            <span className="dropzone-icon">📄</span>
            <p className="dropzone-label">{label}</p>
            <p className="dropzone-hint text-muted">Drag &amp; drop or <span className="text-accent">browse</span> · PDF up to 20MB</p>
          </>
        )}
      </div>
    </label>
  );
}
