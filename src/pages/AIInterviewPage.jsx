import { useMemo, useState } from 'react';
import DifficultySelector from '../components/DifficultySelector';
import FileDropzone from '../components/FileDropzone';
import Spinner from '../components/Spinner';
import { answerAIInterview, startAIInterview, uploadPDF } from '../api';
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
  const [error, setError] = useState('');

  const topicLabel = useMemo(() => {
    if (mode === 'topic') return topic.trim();
    return file?.name || 'Uploaded PDF';
  }, [mode, topic, file]);

  const handleFile = async (selectedFile) => {
    setFile(selectedFile);
    setUploading(true);
    setPreview(null);
    setError('');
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
    if (mode === 'topic' && !topic.trim()) {
      setError('Please enter a topic before starting the AI interview.');
      return;
    }
    if (mode === 'pdf' && !preview?.fileId) {
      setError('Please upload a PDF before starting the AI interview.');
      return;
    }

    setStarting(true);
    setError('');
    setReport(null);
    try {
      const response = await startAIInterview({
        userId: 'user_local',
        ...(mode === 'topic' ? { topic: topic.trim() } : { fileId: preview.fileId }),
        difficulty,
        role: role.trim(),
        company: company.trim(),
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
      setError(`Unable to start AI interview: ${startError.message || 'Try again.'}`);
    } finally {
      setStarting(false);
    }
  };

  const handleAnswer = async () => {
    if (!answer.trim() || !sessionId || !currentQuestion) return;

    setSubmitting(true);
    setError('');
    const savedTurn = {
      question: currentQuestion.question,
      answer: answer.trim(),
    };

    try {
      const response = await answerAIInterview(sessionId, { answerText: answer.trim() });
      setTranscript((prev) => [...prev, savedTurn]);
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
      setError(`Unable to submit answer: ${submitError.message || 'Try again.'}`);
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
    setError('');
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
            <div className="mode-toggle">
              <button
                className={`btn ${mode === 'topic' ? 'btn-primary' : 'btn-outline'}`}
                type="button"
                onClick={() => setMode('topic')}
              >
                Topic Interview
              </button>
              <button
                className={`btn ${mode === 'pdf' ? 'btn-primary' : 'btn-outline'}`}
                type="button"
                onClick={() => setMode('pdf')}
              >
                PDF Interview
              </button>
            </div>

            <div className="card">
              {mode === 'topic' ? (
                <div>
                  <label className="upload-label" htmlFor="ai-topic-input">Interview Topic</label>
                  <input
                    id="ai-topic-input"
                    className="input mt-8"
                    placeholder="e.g. React performance, DBMS normalization, system design"
                    value={topic}
                    onChange={(event) => setTopic(event.target.value)}
                  />
                </div>
              ) : (
                <>
                  <FileDropzone onFile={handleFile} label="Drop the PDF you want the AI interviewer to use" />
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
                <div>
                  <label className="upload-label" htmlFor="ai-role-input">Role</label>
                  <input
                    id="ai-role-input"
                    className="input mt-8"
                    placeholder="e.g. Backend Engineer"
                    value={role}
                    onChange={(event) => setRole(event.target.value)}
                  />
                </div>
                <div>
                  <label className="upload-label" htmlFor="ai-company-input">Company</label>
                  <input
                    id="ai-company-input"
                    className="input mt-8"
                    placeholder="e.g. Zoho, Amazon, Google"
                    value={company}
                    onChange={(event) => setCompany(event.target.value)}
                  />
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
                <div>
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
                  <p className="text-muted" style={{ fontSize: '0.88rem' }}>
                    The AI interviewer will ask focused questions and then give a polite closing
                    report with grammar and theory feedback.
                  </p>
                </div>
              </div>
            </div>

            {error && <div className="error-banner">{error}</div>}

            <button
              className="btn btn-primary btn-lg w-full"
              type="button"
              disabled={starting || uploading}
              onClick={handleStart}
            >
              {starting ? 'Starting AI interview...' : 'Start AI Interview'}
            </button>
          </>
        )}

        {stage === 'interview' && currentQuestion && (
          <>
            <div className="card ai-interview-status">
              <div>
                <p className="text-muted" style={{ fontSize: '0.78rem' }}>
                  {topicLabel || 'AI Interview Session'}
                </p>
                <h2 className="mt-8">Question {questionNumber} of {totalQuestions}</h2>
                {(role || company) && (
                  <p className="text-muted mt-8" style={{ fontSize: '0.82rem' }}>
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
                  <p className="text-muted mb-8" style={{ fontSize: '0.8rem' }}>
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
                placeholder="Answer naturally. The AI will review both your technical understanding and grammar at the end."
                value={answer}
                onChange={(event) => setAnswer(event.target.value)}
                style={{ minHeight: '180px' }}
                disabled={submitting}
              />
              <div className="ai-actions mt-16">
                <button className="btn btn-outline" type="button" onClick={resetInterview}>
                  Cancel
                </button>
                <button
                  className="btn btn-primary"
                  type="button"
                  disabled={submitting || !answer.trim()}
                  onClick={handleAnswer}
                >
                  {submitting ? 'Submitting...' : questionNumber === totalQuestions ? 'Finish Interview' : 'Submit and Continue'}
                </button>
              </div>
            </div>

            {error && <div className="error-banner">{error}</div>}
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
                  <p className="text-muted mb-8" style={{ fontSize: '0.8rem' }}>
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
