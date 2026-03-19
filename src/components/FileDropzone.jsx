import { useCallback, useRef, useState } from 'react';
import './FileDropzone.css';

export default function FileDropzone({
  onFile,
  accept = '.pdf',
  label = 'Drop your PDF here',
  hint = 'Drag and drop or browse. PDF up to 20MB.',
  inputId = 'pdf-upload',
  error = '',
}) {
  const inputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);
  const [file, setFile] = useState(null);

  const selectFile = useCallback((selectedFile) => {
    if (!selectedFile) return;
    setFile(selectedFile);
    onFile(selectedFile);
  }, [onFile]);

  const openFileDialog = useCallback(() => {
    inputRef.current?.click();
  }, []);

  const handleDrop = useCallback((event) => {
    event.preventDefault();
    setDragOver(false);
    selectFile(event.dataTransfer.files?.[0]);
  }, [selectFile]);

  const handleChange = useCallback((event) => {
    selectFile(event.target.files?.[0]);
  }, [selectFile]);

  return (
    <div className="dropzone-wrap">
      <div
        className={`dropzone ${dragOver ? 'dragover' : ''} ${file ? 'has-file' : ''} ${error ? 'has-error' : ''}`}
        role="button"
        tabIndex={0}
        onClick={openFileDialog}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            openFileDialog();
          }
        }}
        onDragOver={(event) => {
          event.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${inputId}-error` : `${inputId}-hint`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          onChange={handleChange}
          className="dropzone-input"
          id={inputId}
        />
        <div className="dropzone-content">
          {file ? (
            <>
              <span className="dropzone-icon success">OK</span>
              <p className="dropzone-filename">{file.name}</p>
              <p className="dropzone-hint text-muted">{(file.size / 1024 / 1024).toFixed(2)} MB | Click to change</p>
            </>
          ) : (
            <>
              <span className="dropzone-icon">PDF</span>
              <p className="dropzone-label">{label}</p>
              <p className="dropzone-hint text-muted" id={`${inputId}-hint`}>{hint}</p>
            </>
          )}
        </div>
      </div>
      {error && (
        <p className="field-error mt-8" id={`${inputId}-error`} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
