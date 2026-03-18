import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import FileDropzone from '../components/FileDropzone';
import DifficultySelector from '../components/DifficultySelector';
import Spinner from '../components/Spinner';
import { useApp } from '../context/AppContext';
import { uploadPDF, startSession } from '../api';
import './UploadPage.css';

export default function UploadPage() {
  const navigate = useNavigate();
  const { setSession } = useApp();

  const [mode, setMode] = useState('pdf');
  const [file, setFile] = useState(null);
  const [topic, setTopic] = useState('');
  const [role, setRole] = useState('');
  const [company, setCompany] = useState('');
  const [difficulty, setDifficulty] = useState('beginner');
  const [preview, setPreview] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState(null);

  const handleFile = async (selectedFile) => {
    setFile(selectedFile);
    setError(null);
    setPreview(null);
    setUploading(true);
    try {
      const response = await uploadPDF(selectedFile, 'user_local');
      setPreview(response);
    } catch (uploadError) {
      setError(`Upload failed: ${uploadError.message || 'Unknown error'}`);
    } finally {
      setUploading(false);
    }
  };

  const handleStart = async () => {
    if (mode === 'pdf' && !preview) {
      setError('Please upload a PDF first.');
      return;
    }
    if (mode === 'topic' && !topic.trim()) {
      setError('Please enter a topic.');
      return;
    }

    setError(null);
    setStarting(true);
    try {
      const payload = {
        userId: 'user_local',
        ...(mode === 'pdf' ? { fileId: preview?.fileId } : { topic: topic.trim() }),
        difficulty,
        role: role.trim(),
        company: company.trim(),
      };
      const response = await startSession(payload);
      setSession({ ...payload, sessionId: response.sessionId });
      navigate(`/session/${response.sessionId}`, {
        state: {
          difficulty,
          topicLabel: mode === 'topic' ? topic : file?.name,
          role: role.trim(),
          company: company.trim(),
        },
      });
    } catch (startError) {
      setError(`Failed to start session: ${startError.message || 'Try again.'}`);
    } finally {
      setStarting(false);
    }
  };

  return (
    <div className="page">
      <div className="container upload-page animate-fadeInUp">
        <div className="upload-header text-center">
          <h1>Start Your Practice Session</h1>
          <p>
            Upload a PDF or choose a topic, set difficulty, and optionally target a role or company
            for sharper interview questions.
          </p>
        </div>

        <div className="mode-toggle">
          <button
            className={`btn ${mode === 'pdf' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setMode('pdf')}
            id="mode-pdf"
          >
            Upload PDF
          </button>
          <button
            className={`btn ${mode === 'topic' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setMode('topic')}
            id="mode-topic"
          >
            Enter Topic
          </button>
        </div>

        <div className="card upload-card">
          {mode === 'pdf' ? (
            <>
              <FileDropzone onFile={handleFile} />
              {uploading && (
                <div className="mt-24 flex justify-center">
                  <Spinner label="Extracting and indexing PDF..." />
                </div>
              )}
              {preview && !uploading && (
                <div className="preview-box mt-24">
                  <div className="flex items-center justify-between mb-8">
                    <span className="badge badge-green">Indexed successfully</span>
                    <span className="text-muted" style={{ fontSize: '0.8rem' }}>{preview.fileId}</span>
                  </div>
                  <p className="preview-text">{preview.preview}</p>
                </div>
              )}
            </>
          ) : (
            <div>
              <label className="upload-label" htmlFor="topic-input">Topic or Subject Area</label>
              <input
                id="topic-input"
                className="input mt-8"
                placeholder="e.g. React hooks, System Design, DBMS, OS concepts"
                value={topic}
                onChange={(event) => setTopic(event.target.value)}
                onKeyDown={(event) => event.key === 'Enter' && handleStart()}
              />
              <p className="text-muted mt-8" style={{ fontSize: '0.82rem' }}>
                We&apos;ll generate questions based on this topic using our knowledge base.
              </p>
            </div>
          )}
        </div>

        <div className="card upload-card">
          <h3 className="section-label">Optional Interview Targeting</h3>
          <p className="text-muted mt-8 upload-subcopy">
            Add a role or company and we&apos;ll bias the questions toward that interview context.
          </p>
          <div className="context-grid mt-16">
            <div>
              <label className="upload-label" htmlFor="role-input">Target Role</label>
              <input
                id="role-input"
                className="input mt-8"
                placeholder="e.g. Frontend Engineer, Data Analyst"
                value={role}
                onChange={(event) => setRole(event.target.value)}
              />
            </div>
            <div>
              <label className="upload-label" htmlFor="company-input">Target Company</label>
              <input
                id="company-input"
                className="input mt-8"
                placeholder="e.g. Google, Microsoft, Swiggy"
                value={company}
                onChange={(event) => setCompany(event.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="card upload-card">
          <h3 className="section-label">Select Difficulty</h3>
          <div className="mt-16">
            <DifficultySelector value={difficulty} onChange={setDifficulty} />
          </div>
        </div>

        {error && (
          <div className="error-banner">{error}</div>
        )}

        <button
          className="btn btn-primary btn-lg w-full"
          onClick={handleStart}
          disabled={starting || uploading}
          id="start-session-btn"
        >
          {starting ? 'Starting...' : 'Start Interview Session'}
        </button>
      </div>
    </div>
  );
}
