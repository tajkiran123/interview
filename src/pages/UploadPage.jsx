import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import FileDropzone from '../components/FileDropzone';
import DifficultySelector from '../components/DifficultySelector';
import Spinner from '../components/Spinner';
import { useFormValidation } from '../hooks/useFormValidation';
import { useApp } from '../context/useApp';
import { uploadPDF, startSession } from '../api';
import {
  VALIDATION_LIMITS,
  normalizeText,
  validateOptionalShortText,
  validatePdfFile,
  validateRequiredShortText,
} from '../utils/validation';
import './UploadPage.css';

export default function UploadPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { setSession, user } = useApp();

  const [mode, setMode] = useState(location.state?.topic ? 'topic' : 'pdf');
  const [file, setFile] = useState(null);
  const [topic, setTopic] = useState(location.state?.topic || '');
  const [role, setRole] = useState('');
  const [company, setCompany] = useState('');
  const [difficulty, setDifficulty] = useState('beginner');
  const [preview, setPreview] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [starting, setStarting] = useState(false);
  const formValues = { company, file: preview?.fileId || '', role, topic };
  const validators = {
    ...(mode === 'topic' ? { topic: (value) => validateRequiredShortText(value, 'Topic', 3, VALIDATION_LIMITS.topicMax) } : {}),
    ...(mode === 'pdf' ? { file: (value) => (value ? '' : 'Please upload a valid PDF before starting.') } : {}),
    role: (value) => validateOptionalShortText(value, 'Role', 2, VALIDATION_LIMITS.roleMax),
    company: (value) => validateOptionalShortText(value, 'Company', 2, VALIDATION_LIMITS.companyMax),
  };
  const {
    errors,
    handleFieldBlur,
    resetErrors,
    setErrors,
    setFieldError,
    validateForm,
    validateTouchedField,
  } = useFormValidation(validators);

  const handleFile = async (selectedFile) => {
    const fileError = validatePdfFile(selectedFile);
    setFile(selectedFile);
    setPreview(null);

    if (fileError) {
      setFieldError('file', fileError);
      return;
    }

    validateTouchedField('file', { ...formValues, file: 'pending-upload' });
    setUploading(true);
    try {
      const response = await uploadPDF(selectedFile, user.id);
      setPreview(response);
      validateTouchedField('file', { ...formValues, file: response.fileId });
    } catch (uploadError) {
      setFieldError('file', `Upload failed: ${uploadError.message || 'Unknown error'}`);
    } finally {
      setUploading(false);
    }
  };

  const handleStart = async (event) => {
    event.preventDefault();
    const nextErrors = validateForm(formValues);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setStarting(true);
    resetErrors();
    try {
      const payload = {
        userId: user.id,
        ...(mode === 'pdf' ? { fileId: preview?.fileId } : { topic: normalizeText(topic) }),
        difficulty,
        role: normalizeText(role),
        company: normalizeText(company),
      };
      const response = await startSession(payload);
      setSession({ ...payload, sessionId: response.sessionId });
      navigate(`/session/${response.sessionId}`, {
        state: {
          difficulty,
          topicLabel: mode === 'topic' ? normalizeText(topic) : file?.name,
          role: normalizeText(role),
          company: normalizeText(company),
        },
      });
    } catch (startError) {
      setErrors({
        form: `Failed to start session: ${startError.message || 'Try again.'}`,
      });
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

        <div className="mode-toggle" role="tablist" aria-label="Practice input mode">
          <button
            className={`btn ${mode === 'pdf' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => {
              setMode('pdf');
              resetErrors();
            }}
            id="mode-pdf"
            type="button"
            role="tab"
            aria-selected={mode === 'pdf'}
          >
            Upload PDF
          </button>
          <button
            className={`btn ${mode === 'topic' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => {
              setMode('topic');
              resetErrors();
            }}
            id="mode-topic"
            type="button"
            role="tab"
            aria-selected={mode === 'topic'}
          >
            Enter Topic
          </button>
        </div>

        <form className="upload-form" onSubmit={handleStart} noValidate>
          <div className="card upload-card">
            {mode === 'pdf' ? (
              <>
                <FileDropzone
                  onFile={handleFile}
                  inputId="practice-pdf-upload"
                  error={errors.file}
                />
                {uploading && (
                  <div className="mt-24 flex justify-center">
                    <Spinner label="Extracting and indexing PDF..." />
                  </div>
                )}
                {preview && !uploading && (
                  <div className="preview-box mt-24">
                    <div className="preview-meta mb-8">
                      <span className="badge badge-green">Indexed successfully</span>
                      <span className="text-muted preview-id">{preview.fileId}</span>
                    </div>
                    <p className="preview-text">{preview.preview}</p>
                  </div>
                )}
              </>
            ) : (
              <div className="form-field">
                <label className="upload-label" htmlFor="topic-input">Topic or Subject Area</label>
                <input
                  id="topic-input"
                  className="input mt-8"
                  placeholder="e.g. React hooks, System Design, DBMS, OS concepts"
                  value={topic}
                  required={mode === 'topic'}
                  maxLength={VALIDATION_LIMITS.topicMax}
                  onChange={(event) => {
                    const nextValue = event.target.value;
                    setTopic(nextValue);
                    validateTouchedField('topic', { ...formValues, topic: nextValue });
                  }}
                  onBlur={() => handleFieldBlur('topic', { ...formValues, topic })}
                  aria-invalid={Boolean(errors.topic)}
                  aria-describedby={errors.topic ? 'topic-error' : 'topic-help'}
                />
                <p className="field-help mt-8" id="topic-help">
                  Use a real topic name so the interview can generate grounded questions.
                </p>
                {errors.topic && <p className="field-error" id="topic-error" role="alert">{errors.topic}</p>}
              </div>
            )}
          </div>

          <div className="card upload-card">
            <h3 className="section-label">Optional Interview Targeting</h3>
            <p className="text-muted mt-8 upload-subcopy">
              Add a role or company and we&apos;ll bias the questions toward that interview context.
            </p>
            <div className="context-grid mt-16">
              <div className="form-field">
                <label className="upload-label" htmlFor="role-input">Target Role</label>
                <input
                  id="role-input"
                  className="input mt-8"
                  placeholder="e.g. Frontend Engineer, Data Analyst"
                  value={role}
                  maxLength={VALIDATION_LIMITS.roleMax}
                  autoComplete="organization-title"
                  onChange={(event) => {
                    const nextValue = event.target.value;
                    setRole(nextValue);
                    validateTouchedField('role', { ...formValues, role: nextValue });
                  }}
                  onBlur={() => handleFieldBlur('role', { ...formValues, role })}
                  aria-invalid={Boolean(errors.role)}
                  aria-describedby={errors.role ? 'role-error' : 'role-help'}
                />
                <p className="field-help" id="role-help">Optional. Add a target role for more interview-specific questions.</p>
                {errors.role && <p className="field-error" id="role-error" role="alert">{errors.role}</p>}
              </div>

              <div className="form-field">
                <label className="upload-label" htmlFor="company-input">Target Company</label>
                <input
                  id="company-input"
                  className="input mt-8"
                  placeholder="e.g. Google, Microsoft, Swiggy"
                  value={company}
                  maxLength={VALIDATION_LIMITS.companyMax}
                  autoComplete="organization"
                  onChange={(event) => {
                    const nextValue = event.target.value;
                    setCompany(nextValue);
                    validateTouchedField('company', { ...formValues, company: nextValue });
                  }}
                  onBlur={() => handleFieldBlur('company', { ...formValues, company })}
                  aria-invalid={Boolean(errors.company)}
                  aria-describedby={errors.company ? 'company-error' : 'company-help'}
                />
                <p className="field-help" id="company-help">Optional. Include the company if you want the practice flow tuned to that context.</p>
                {errors.company && <p className="field-error" id="company-error" role="alert">{errors.company}</p>}
              </div>
            </div>
          </div>

          <div className="card upload-card">
            <h3 className="section-label">Select Difficulty</h3>
            <div className="mt-16">
              <DifficultySelector value={difficulty} onChange={setDifficulty} />
            </div>
          </div>

          {errors.form && (
            <div className="error-banner" role="alert" aria-live="polite">{errors.form}</div>
          )}

          <button
            className="btn btn-primary btn-lg w-full"
            type="submit"
            disabled={starting || uploading}
            id="start-session-btn"
          >
            {starting ? 'Starting...' : 'Start Interview Session'}
          </button>
        </form>
      </div>
    </div>
  );
}
