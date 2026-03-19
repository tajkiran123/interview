import { useMemo, useState } from 'react';
import DifficultySelector from '../components/DifficultySelector';
import FileDropzone from '../components/FileDropzone';
import Spinner from '../components/Spinner';
import { answerAIInterview, startAIInterview, uploadPDF } from '../api';
import { useFormValidation } from '../hooks/useFormValidation';
import { useApp } from '../context/useApp';
import {
  VALIDATION_LIMITS,
  normalizeText,
  validateLongFormText,
  validateOptionalShortText,
  validatePdfFile,
  validateRequiredShortText,
} from '../utils/validation';
import './AIInterviewPage.css';

function FeedbackList({ title, items, renderItem }) {
  return (
    <div className="card ai-feedback-card">
      <h3 className="mb-16">{title}</h3>
      {items?.length ? (
        <div className="ai-feedback-list">
          {items.map((item, index) => (
            <div key={`${title}-${index}`} className="ai-feedback-item">
              {renderItem(item)}
            </div>
          ))}
        </div>
      ) : (
        <p className="text-muted" style={{ fontSize: '0.9rem' }}>
          No major issues were detected in this category.
        </p>
      )}
    </div>
  );
}

export default function AIInterviewPage() {
  const { user } = useApp();
  const [mode, setMode] = useState('topic');
  const [topic, setTopic] = useState('');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [role, setRole] = useState('');
  const [company, setCompany] = useState('');
  const [difficulty, setDifficulty] = useState('intermediate');
  const [uploading, setUploading] = useState(false);
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [stage, setStage] = useState('setup');
  const [sessionId, setSessionId] = useState(null);
  const [questionNumber, setQuestionNumber] = useState(1);
  const [totalQuestions, setTotalQuestions] = useState(3);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [answer, setAnswer] = useState('');
  const [transcript, setTranscript] = useState([]);
  const [report, setReport] = useState(null);
  const setupValues = {
    company,
    file: preview?.fileId || '',
    role,
    topic,
  };
  const topicLabel = useMemo(() => {
    if (mode === 'topic') return normalizeText(topic);
    return file?.name || 'Uploaded PDF';
  }, [mode, topic, file]);
  const setupValidators = {
    ...(mode === 'topic' ? { topic: (value) => validateRequiredShortText(value, 'Topic', 3, VALIDATION_LIMITS.topicMax) } : {}),
    ...(mode === 'pdf' ? { file: (value) => (value ? '' : 'Please upload a valid PDF before starting.') } : {}),
    role: (value) => validateOptionalShortText(value, 'Role', 2, VALIDATION_LIMITS.roleMax),
    company: (value) => validateOptionalShortText(value, 'Company', 2, VALIDATION_LIMITS.companyMax),
  };
  const answerValidators = {
    answer: (value) => validateLongFormText(value, 'Answer', {
      minWords: 4,
      minLength: 20,
      maxLength: VALIDATION_LIMITS.longFormMax,
    }),
  };
  const setupForm = useFormValidation(setupValidators);
  const answerForm = useFormValidation(answerValidators);
  const errors = { ...setupForm.errors, ...answerForm.errors };

  const handleFile = async (selectedFile) => {
    const fileError = validatePdfFile(selectedFile);
    setFile(selectedFile);
    setPreview(null);

    if (fileError) {
      setupForm.setFieldError('file', fileError);
      return;
    }

    setupForm.validateTouchedField('file', { ...setupValues, file: 'pending-upload' });
    setUploading(true);
    try {
      const response = await uploadPDF(selectedFile, user.id);
      setPreview(response);
      setupForm.validateTouchedField('file', { ...setupValues, file: response.fileId });
    } catch (uploadError) {
      setupForm.setFieldError('file', `Upload failed: ${uploadError.message || 'Unknown error'}`);
    } finally {
      setUploading(false);
    }
  };

  const handleStart = async (event) => {
    event.preventDefault();
    const nextErrors = setupForm.validateForm(setupValues);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setStarting(true);
    setupForm.resetErrors();
    answerForm.resetErrors();
    setReport(null);
    try {
      const response = await startAIInterview({
        userId: user.id,
        ...(mode === 'topic' ? { topic: normalizeText(topic) } : { fileId: preview.fileId }),
        difficulty,
        role: normalizeText(role),
        company: normalizeText(company),
        totalQuestions,
      });
      setSessionId(response.sessionId);
      setQuestionNumber(response.questionNumber || 1);
      setTotalQuestions(response.totalQuestions || totalQuestions);
      setCurrentQuestion(response.question);
      setTranscript([]);
      setAnswer('');
      setStage('interview');
    } catch (startError) {
      setupForm.setFormError(`Unable to start AI interview: ${startError.message || 'Try again.'}`);
    } finally {
      setStarting(false);
    }
  };

  const handleAnswer = async () => {
    const answerError = answerValidators.answer(answer);
    if (answerError || !sessionId || !currentQuestion) {
      answerForm.setFieldError('answer', answerError || errors.answer || 'Please answer the current question before continuing.');
      return;
    }

    setSubmitting(true);
    answerForm.resetErrors();
    const savedTurn = {
      question: currentQuestion.question,
      answer: normalizeText(answer),
    };

    try {
      const response = await answerAIInterview(sessionId, { answerText: normalizeText(answer) });
      setTranscript((previous) => [...previous, savedTurn]);
      setAnswer('');

      if (response.done) {
        setReport(response.report);
        setCurrentQuestion(null);
        setStage('report');
      } else {
        setQuestionNumber(response.questionNumber);
        setTotalQuestions(response.totalQuestions || totalQuestions);
        setCurrentQuestion(response.question);
      }
    } catch (submitError) {
      answerForm.setFieldError('answer', `Unable to submit answer: ${submitError.message || 'Try again.'}`);
    } finally {
      setSubmitting(false);
    }
  };

  const resetInterview = () => {
    setStage('setup');
    setSessionId(null);
    setCurrentQuestion(null);
    setTranscript([]);
    setReport(null);
    setAnswer('');
    setupForm.resetErrors();
    answerForm.resetErrors();
  };

  return (
    <div className="page">
      <div className="container ai-interview-page animate-fadeInUp">
        <div className="ai-hero card">
          <span className="badge badge-blue mb-16">AI Interview</span>
          <h1>Take a Realistic AI Interview</h1>
          <p className="mt-8">
            Start an interview on a topic or PDF, hear the interviewer through Murf voice when available,
            and receive gentle final feedback on grammatical and theoretical mistakes.
          </p>
        </div>

        {stage === 'setup' && (
          <>
            <div className="mode-toggle" role="tablist" aria-label="AI interview source">
              <button
                className={`btn ${mode === 'topic' ? 'btn-primary' : 'btn-outline'}`}
                type="button"
                onClick={() => {
                  setMode('topic');
                  setupForm.resetErrors();
                }}
                role="tab"
                aria-selected={mode === 'topic'}
              >
                Topic Interview
              </button>
              <button
                className={`btn ${mode === 'pdf' ? 'btn-primary' : 'btn-outline'}`}
                type="button"
                onClick={() => {
                  setMode('pdf');
                  setupForm.resetErrors();
                }}
                role="tab"
                aria-selected={mode === 'pdf'}
              >
                PDF Interview
              </button>
            </div>

            <form className="ai-interview-form" onSubmit={handleStart} noValidate>
              <div className="card">
                {mode === 'topic' ? (
                  <div className="form-field">
                    <label className="upload-label" htmlFor="ai-topic-input">Interview Topic</label>
                    <input
                      id="ai-topic-input"
                      className="input mt-8"
                      placeholder="e.g. React performance, DBMS normalization, system design"
                      value={topic}
                      required={mode === 'topic'}
                      maxLength={VALIDATION_LIMITS.topicMax}
                      onChange={(event) => {
                        const nextValue = event.target.value;
                        setTopic(nextValue);
                        setupForm.validateTouchedField('topic', { ...setupValues, topic: nextValue });
                      }}
                      onBlur={() => setupForm.handleFieldBlur('topic', { ...setupValues, topic })}
                      aria-invalid={Boolean(errors.topic)}
                      aria-describedby={errors.topic ? 'ai-topic-error' : 'ai-topic-help'}
                    />
                    <p id="ai-topic-help" className="field-help mt-8">
                      Use a real topic name so the AI interviewer can ask grounded questions.
                    </p>
                    {errors.topic && <p id="ai-topic-error" className="field-error" role="alert">{errors.topic}</p>}
                  </div>
                ) : (
                  <>
                    <FileDropzone
                      onFile={handleFile}
                      label="Drop the PDF you want the AI interviewer to use"
                      inputId="ai-interview-pdf-upload"
                      error={errors.file}
                    />
                    {uploading && (
                      <div className="mt-24 flex justify-center">
                        <Spinner label="Preparing your PDF for AI interview..." />
                      </div>
                    )}
                    {preview && !uploading && (
                      <div className="preview-box mt-24">
                        <span className="badge badge-green">Ready for interview</span>
                        <p className="preview-text mt-12">{preview.preview}</p>
                      </div>
                    )}
                  </>
                )}
              </div>

              <div className="card">
                <h3 className="section-label">Interview Context</h3>
                <div className="context-grid mt-16">
                  <div className="form-field">
                    <label className="upload-label" htmlFor="ai-role-input">Role</label>
                    <input
                      id="ai-role-input"
                      className="input mt-8"
                      placeholder="e.g. Backend Engineer"
                      value={role}
                      maxLength={VALIDATION_LIMITS.roleMax}
                      autoComplete="organization-title"
                      onChange={(event) => {
                        const nextValue = event.target.value;
                        setRole(nextValue);
                        setupForm.validateTouchedField('role', { ...setupValues, role: nextValue });
                      }}
                      onBlur={() => setupForm.handleFieldBlur('role', { ...setupValues, role })}
                      aria-invalid={Boolean(errors.role)}
                      aria-describedby={errors.role ? 'ai-role-error' : 'ai-role-help'}
                    />
                    <p id="ai-role-help" className="field-help">Optional. Add the role to tailor the interviewer&apos;s questions.</p>
                    {errors.role && <p id="ai-role-error" className="field-error" role="alert">{errors.role}</p>}
                  </div>

                  <div className="form-field">
                    <label className="upload-label" htmlFor="ai-company-input">Company</label>
                    <input
                      id="ai-company-input"
                      className="input mt-8"
                      placeholder="e.g. Zoho, Amazon, Google"
                      value={company}
                      maxLength={VALIDATION_LIMITS.companyMax}
                      autoComplete="organization"
                      onChange={(event) => {
                        const nextValue = event.target.value;
                        setCompany(nextValue);
                        setupForm.validateTouchedField('company', { ...setupValues, company: nextValue });
                      }}
                      onBlur={() => setupForm.handleFieldBlur('company', { ...setupValues, company })}
                      aria-invalid={Boolean(errors.company)}
                      aria-describedby={errors.company ? 'ai-company-error' : 'ai-company-help'}
                    />
                    <p id="ai-company-help" className="field-help">Optional. Use a company name to make the interview feel more realistic.</p>
                    {errors.company && <p id="ai-company-error" className="field-error" role="alert">{errors.company}</p>}
                  </div>
                </div>
              </div>

              <div className="card">
                <h3 className="section-label">Difficulty</h3>
                <div className="mt-16">
                  <DifficultySelector value={difficulty} onChange={setDifficulty} />
                </div>
              </div>

              <div className="card">
                <h3 className="section-label">Interview Length</h3>
                <div className="context-grid mt-16">
                  <div className="form-field">
                    <label className="upload-label" htmlFor="ai-question-count">Number of Questions</label>
                    <select
                      id="ai-question-count"
                      className="input mt-8"
                      value={totalQuestions}
                      onChange={(event) => setTotalQuestions(Number(event.target.value))}
                    >
                      <option value={3}>3 questions</option>
                      <option value={4}>4 questions</option>
                      <option value={5}>5 questions</option>
                    </select>
                  </div>
                  <div>
                    <p className="text-muted ai-length-copy">
                      The AI interviewer will ask focused questions and then give a polite closing
                      report with grammar and theory feedback.
                    </p>
                  </div>
                </div>
              </div>

              {errors.form && <div className="error-banner" role="alert">{errors.form}</div>}

              <button
                className="btn btn-primary btn-lg w-full"
                type="submit"
                disabled={starting || uploading}
              >
                {starting ? 'Starting AI interview...' : 'Start AI Interview'}
              </button>
            </form>
          </>
        )}

        {stage === 'interview' && currentQuestion && (
          <>
            <div className="card ai-interview-status">
              <div>
                <p className="text-muted ai-session-label">
                  {topicLabel || 'AI Interview Session'}
                </p>
                <h2 className="mt-8">Question {questionNumber} of {totalQuestions}</h2>
                {(role || company) && (
                  <p className="text-muted mt-8 ai-target-line">
                    Targeting {[role, company].filter(Boolean).join(' | ')}
                  </p>
                )}
              </div>
              <span className="badge badge-purple">
                {currentQuestion.type || 'technical'}
              </span>
            </div>

            {transcript.length > 0 && (
              <div className="card">
                <h3 className="mb-16">Interview Transcript</h3>
                <div className="transcript-list">
                  {transcript.map((turn, index) => (
                    <div key={`turn-${index}`} className="transcript-item">
                      <p className="transcript-question">AI: {turn.question}</p>
                      <p className="transcript-answer">You: {turn.answer}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="card question-card">
              <div className="q-label">Current AI Interview Question</div>
              <h2 className="question-text">{currentQuestion.question}</h2>
              {currentQuestion.audioUrl && (
                <div className="audio-block mt-16">
                  <p className="text-muted mb-8 ai-audio-label">
                    Interviewer voice
                  </p>
                  <audio controls src={currentQuestion.audioUrl} className="ai-audio-player">
                    Your browser does not support audio playback.
                  </audio>
                </div>
              )}
            </div>

            <div className="card">
              <label className="upload-label" htmlFor="ai-answer-input">Your Answer</label>
              <textarea
                id="ai-answer-input"
                className="input mt-8"
                placeholder="Answer naturally. Explain the concept, add an example, and mention trade-offs or constraints."
                value={answer}
                maxLength={VALIDATION_LIMITS.longFormMax}
                onChange={(event) => {
                  const nextValue = event.target.value;
                  setAnswer(nextValue);
                  answerForm.validateTouchedField('answer', { answer: nextValue });
                }}
                onBlur={() => answerForm.handleFieldBlur('answer', { answer })}
                style={{ minHeight: '180px' }}
                disabled={submitting}
                aria-invalid={Boolean(errors.answer)}
                aria-describedby={errors.answer ? 'ai-answer-error' : 'ai-answer-help'}
              />
              <p id="ai-answer-help" className="field-help mt-8">
                Aim for a clear, sentence-based answer instead of fragments or random text.
              </p>
              {errors.answer && <p id="ai-answer-error" className="field-error" role="alert">{errors.answer}</p>}
              <div className="ai-actions mt-16">
                <button className="btn btn-outline" type="button" onClick={resetInterview}>
                  Cancel
                </button>
                <button
                  className="btn btn-primary"
                  type="button"
                  disabled={submitting}
                  onClick={handleAnswer}
                >
                  {submitting ? 'Submitting...' : questionNumber === totalQuestions ? 'Finish Interview' : 'Submit and Continue'}
                </button>
              </div>
            </div>
          </>
        )}

        {stage === 'report' && report && (
          <>
            <div className="card ai-report-hero">
              <span className="badge badge-green mb-16">Interview Complete</span>
              <h2>AI Interview Feedback</h2>
              <p className="mt-12">{report.summary}</p>
              {report.audioUrl && (
                <div className="audio-block mt-16">
                  <p className="text-muted mb-8 ai-audio-label">
                    Spoken summary
                  </p>
                  <audio controls src={report.audioUrl} className="ai-audio-player">
                    Your browser does not support audio playback.
                  </audio>
                </div>
              )}
            </div>

            <div className="card">
              <h3 className="mb-16">Strengths</h3>
              <div className="ai-feedback-list">
                {report.strengths?.map((strength, index) => (
                  <div key={`strength-${index}`} className="ai-feedback-item">
                    <p>{strength}</p>
                  </div>
                ))}
              </div>
            </div>

            <FeedbackList
              title="Grammatical Mistakes"
              items={report.grammatical_mistakes}
              renderItem={(item) => (
                <>
                  <p className="ai-feedback-title">{item.issue}</p>
                  <p className="text-muted mt-8"><strong>Example:</strong> {item.example}</p>
                  <p className="mt-8"><strong>Suggestion:</strong> {item.suggestion}</p>
                </>
              )}
            />

            <FeedbackList
              title="Theoretical Mistakes"
              items={report.theoretical_mistakes}
              renderItem={(item) => (
                <>
                  <p className="ai-feedback-title">{item.issue}</p>
                  <p className="text-muted mt-8"><strong>Related question:</strong> {item.question}</p>
                  <p className="mt-8"><strong>Guidance:</strong> {item.guidance}</p>
                </>
              )}
            />

            <div className="card ai-report-closing">
              <h3 className="mb-12">Final Note</h3>
              <p>{report.encouragement}</p>
            </div>

            <div className="ai-actions">
              <button className="btn btn-outline" type="button" onClick={resetInterview}>
                Start Another AI Interview
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
