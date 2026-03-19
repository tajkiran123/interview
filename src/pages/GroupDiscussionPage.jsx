import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  createGroupDiscussion,
  getGroupDiscussion,
  joinGroupDiscussion,
  listGroupDiscussions,
  postGroupDiscussionMessage,
} from '../api';
import { useFormValidation } from '../hooks/useFormValidation';
import { useApp } from '../context/useApp';
import {
  VALIDATION_LIMITS,
  normalizeText,
  validateLongFormText,
  validateOptionalShortText,
  validateRequiredShortText,
  validateThreadId,
} from '../utils/validation';
import './GroupDiscussionPage.css';

function ThreadCard({ thread, onOpen }) {
  return (
    <button type="button" className="thread-card" onClick={() => onOpen(thread.threadId)}>
      <div className="thread-card-top">
        <span className="badge badge-blue">Thread</span>
        <span className="thread-card-id">{thread.threadId}</span>
      </div>
      <h3>{thread.topic}</h3>
      {thread.objective && <p className="thread-card-objective">{thread.objective}</p>}
      <p className="thread-card-meta">
        {thread.messageCount} messages | {thread.participants.length} participants
      </p>
    </button>
  );
}

export default function GroupDiscussionPage() {
  const { user } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const [topic, setTopic] = useState('');
  const [objective, setObjective] = useState('');
  const [openingMessage, setOpeningMessage] = useState('');
  const [threadIdInput, setThreadIdInput] = useState('');
  const [message, setMessage] = useState('');
  const [recentThreads, setRecentThreads] = useState([]);
  const [currentThread, setCurrentThread] = useState(null);
  const [loadingThreads, setLoadingThreads] = useState(true);
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);
  const [posting, setPosting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [generalError, setGeneralError] = useState('');
  const userName = user?.name || 'Member';
  const localUserId = user?.id;
  const queryThreadId = normalizeText(searchParams.get('thread') || '').toLowerCase();
  const inviteLink = useMemo(() => {
    if (typeof window === 'undefined' || !currentThread?.threadId) {
      return '';
    }
    const url = new URL('/group-discussion', window.location.origin);
    url.searchParams.set('thread', currentThread.threadId);
    return url.toString();
  }, [currentThread?.threadId]);

  const createForm = useFormValidation({
    topic: (value) => validateRequiredShortText(value, 'Topic', 4, VALIDATION_LIMITS.topicMax),
    objective: (value) => validateOptionalShortText(value, 'Objective', 8, VALIDATION_LIMITS.objectiveMax),
    openingMessage: (value) => validateLongFormText(value, 'Opening message', {
      minWords: 6,
      minLength: 30,
      maxLength: 1200,
    }),
  });
  const joinForm = useFormValidation({
    threadId: (value) => validateThreadId(value),
  });
  const messageForm = useFormValidation({
    message: (value) => validateLongFormText(value, 'Message', {
      minWords: 3,
      minLength: 12,
      maxLength: 1200,
    }),
  });

  const syncThreadInUrl = useCallback((threadId) => {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      if (threadId) {
        next.set('thread', threadId);
      } else {
        next.delete('thread');
      }
      return next;
    });
  }, [setSearchParams]);

  const loadRecentThreads = useCallback(async () => {
    setLoadingThreads(true);
    try {
      const data = await listGroupDiscussions();
      setRecentThreads(data.threads || []);
      setGeneralError('');
    } catch (error) {
      setGeneralError(`Unable to load discussions: ${error.message || 'Try again.'}`);
    } finally {
      setLoadingThreads(false);
    }
  }, []);

  const loadThread = useCallback(async (threadId, { silent = false } = {}) => {
    if (!threadId) {
      return;
    }

    if (!silent) {
      setRefreshing(true);
    }

    try {
      const thread = await getGroupDiscussion(threadId);
      setCurrentThread(thread);
      setThreadIdInput(thread.threadId);
      syncThreadInUrl(thread.threadId);
      setGeneralError('');
    } catch (error) {
      setGeneralError(`Unable to open thread: ${error.message || 'Try again.'}`);
    } finally {
      if (!silent) {
        setRefreshing(false);
      }
    }
  }, [syncThreadInUrl]);

  useEffect(() => {
    loadRecentThreads();
  }, [loadRecentThreads]);

  useEffect(() => {
    if (!queryThreadId) {
      return;
    }

    const threadIdError = validateThreadId(queryThreadId);
    if (threadIdError) {
      setGeneralError(threadIdError);
      return;
    }

    setThreadIdInput(queryThreadId);
    loadThread(queryThreadId);
  }, [loadThread, queryThreadId]);

  useEffect(() => {
    if (!currentThread?.threadId) return undefined;

    const intervalId = window.setInterval(() => {
      loadThread(currentThread.threadId, { silent: true });
    }, 10000);

    return () => window.clearInterval(intervalId);
  }, [currentThread?.threadId, loadThread]);

  const handleCreate = async (event) => {
    event.preventDefault();
    const nextErrors = createForm.validateForm({ objective, openingMessage, topic });
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setCreating(true);
    createForm.resetErrors();
    setGeneralError('');

    try {
      const thread = await createGroupDiscussion({
        userId: localUserId,
        userName: normalizeText(userName),
        topic: normalizeText(topic),
        objective: normalizeText(objective),
        openingMessage: normalizeText(openingMessage),
      });
      setCurrentThread(thread);
      setThreadIdInput(thread.threadId);
      syncThreadInUrl(thread.threadId);
      setTopic('');
      setObjective('');
      setOpeningMessage('');
      await loadRecentThreads();
    } catch (error) {
      setGeneralError(`Unable to create discussion: ${error.message || 'Try again.'}`);
    } finally {
      setCreating(false);
    }
  };

  const handleJoin = async (event) => {
    event.preventDefault();
    const nextErrors = joinForm.validateForm({ threadId: threadIdInput });
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setJoining(true);
    joinForm.resetErrors();
    setGeneralError('');

    try {
      const normalizedThreadId = normalizeText(threadIdInput).toLowerCase();
      const joined = await joinGroupDiscussion(normalizedThreadId, {
        userId: localUserId,
        userName: normalizeText(userName),
      });
      setCurrentThread(joined);
      setThreadIdInput(joined.threadId);
      syncThreadInUrl(joined.threadId);
      await loadRecentThreads();
    } catch (error) {
      setGeneralError(`Unable to join discussion: ${error.message || 'Try again.'}`);
    } finally {
      setJoining(false);
    }
  };

  const handlePostMessage = async (event) => {
    event.preventDefault();
    if (!currentThread?.threadId) return;

    const nextErrors = messageForm.validateForm({ message });
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setPosting(true);
    messageForm.resetErrors();
    setGeneralError('');

    try {
      const updated = await postGroupDiscussionMessage(currentThread.threadId, {
        userId: localUserId,
        userName: normalizeText(userName),
        content: normalizeText(message),
      });
      setCurrentThread(updated);
      setMessage('');
      await loadRecentThreads();
    } catch (error) {
      setGeneralError(`Unable to send message: ${error.message || 'Try again.'}`);
    } finally {
      setPosting(false);
    }
  };

  const handleCopyInviteLink = async () => {
    if (!inviteLink || !navigator.clipboard?.writeText) return;
    await navigator.clipboard.writeText(inviteLink);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  };

  return (
    <div className="page">
      <div className="container group-discussion-page animate-fadeInUp">
        <div className="discussion-hero card">
          <span className="badge badge-blue mb-16">Group Discussion</span>
          <h1>Run a structured discussion with multiple participants</h1>
          <p className="mt-8">
            Create a discussion thread, invite others with a shareable link, and keep the conversation
            organized in one shared space.
          </p>
        </div>

        <div className="discussion-grid">
          <form className="card discussion-form" onSubmit={handleCreate} noValidate>
            <h2>Create a Thread</h2>
            <p className="text-muted mt-8">
              Posting as <strong>{userName}</strong>{user?.isGuest ? ' using a guest account.' : '.'}
            </p>

            <div className="form-field mt-16">
              <label htmlFor="discussion-topic" className="upload-label">Discussion Topic</label>
              <input
                id="discussion-topic"
                className="input mt-8"
                value={topic}
                required
                maxLength={VALIDATION_LIMITS.topicMax}
                onChange={(event) => {
                  const nextValue = event.target.value;
                  setTopic(nextValue);
                  createForm.validateTouchedField('topic', { objective, openingMessage, topic: nextValue });
                }}
                onBlur={() => createForm.handleFieldBlur('topic', { objective, openingMessage, topic })}
                placeholder="e.g. Event-driven architecture trade-offs"
                aria-invalid={Boolean(createForm.errors.topic)}
                aria-describedby={createForm.errors.topic ? 'discussion-topic-error' : 'discussion-topic-help'}
              />
              <p className="field-help" id="discussion-topic-help">Use a specific discussion topic so collaborators know what to focus on.</p>
              {createForm.errors.topic && <p id="discussion-topic-error" className="field-error" role="alert">{createForm.errors.topic}</p>}
            </div>

            <div className="form-field mt-16">
              <label htmlFor="discussion-objective" className="upload-label">Objective</label>
              <input
                id="discussion-objective"
                className="input mt-8"
                value={objective}
                maxLength={VALIDATION_LIMITS.objectiveMax}
                onChange={(event) => {
                  const nextValue = event.target.value;
                  setObjective(nextValue);
                  createForm.validateTouchedField('objective', { objective: nextValue, openingMessage, topic });
                }}
                onBlur={() => createForm.handleFieldBlur('objective', { objective, openingMessage, topic })}
                placeholder="Optional. e.g. Compare practical approaches for scaling"
                aria-invalid={Boolean(createForm.errors.objective)}
                aria-describedby={createForm.errors.objective ? 'discussion-objective-error' : 'discussion-objective-help'}
              />
              <p className="field-help" id="discussion-objective-help">Optional. Add a short objective if you want the thread to stay tightly scoped.</p>
              {createForm.errors.objective && <p id="discussion-objective-error" className="field-error" role="alert">{createForm.errors.objective}</p>}
            </div>

            <div className="form-field mt-16">
              <label htmlFor="discussion-opening-message" className="upload-label">Opening Message</label>
              <textarea
                id="discussion-opening-message"
                className="input mt-8"
                value={openingMessage}
                maxLength={1200}
                rows={6}
                onChange={(event) => {
                  const nextValue = event.target.value;
                  setOpeningMessage(nextValue);
                  createForm.validateTouchedField('openingMessage', { objective, openingMessage: nextValue, topic });
                }}
                onBlur={() => createForm.handleFieldBlur('openingMessage', { objective, openingMessage, topic })}
                placeholder="Open the discussion with context, a question, and what you want the group to focus on."
                style={{ minHeight: '140px' }}
                aria-invalid={Boolean(createForm.errors.openingMessage)}
                aria-describedby={createForm.errors.openingMessage ? 'discussion-opening-message-error' : 'discussion-opening-message-help'}
              />
              <p className="field-help" id="discussion-opening-message-help">Add enough context that another participant can jump in without extra explanation.</p>
              {createForm.errors.openingMessage && <p id="discussion-opening-message-error" className="field-error" role="alert">{createForm.errors.openingMessage}</p>}
            </div>

            <button className="btn btn-primary mt-24" type="submit" disabled={creating}>
              {creating ? 'Creating thread...' : 'Create Discussion'}
            </button>
          </form>

          <div className="discussion-side">
            <form className="card join-card" onSubmit={handleJoin} noValidate>
              <h2>Join a Thread</h2>
              <div className="form-field mt-16">
                <label htmlFor="thread-id-input" className="upload-label">Thread ID</label>
                <input
                  id="thread-id-input"
                  className="input mt-8"
                  value={threadIdInput}
                  required
                  maxLength={VALIDATION_LIMITS.threadIdMax}
                  spellCheck="false"
                  onChange={(event) => {
                    const nextValue = event.target.value;
                    setThreadIdInput(nextValue);
                    joinForm.validateTouchedField('threadId', { threadId: nextValue });
                  }}
                  onBlur={() => joinForm.handleFieldBlur('threadId', { threadId: threadIdInput })}
                  placeholder="Paste a thread ID or open a shared invite link"
                  aria-invalid={Boolean(joinForm.errors.threadId)}
                  aria-describedby={joinForm.errors.threadId ? 'thread-id-error' : 'thread-id-help'}
                />
                <p className="field-help" id="thread-id-help">Each discussion has a unique thread ID. Invite links will fill this automatically.</p>
                {joinForm.errors.threadId && <p id="thread-id-error" className="field-error" role="alert">{joinForm.errors.threadId}</p>}
              </div>
              <button className="btn btn-outline mt-16" type="submit" disabled={joining}>
                {joining ? 'Joining...' : 'Join Discussion'}
              </button>
            </form>

            <div className="card recent-threads-card">
              <div className="recent-threads-header">
                <h2>Recent Threads</h2>
                <button className="btn btn-ghost btn-sm" type="button" onClick={loadRecentThreads} disabled={loadingThreads}>
                  {loadingThreads ? 'Refreshing...' : 'Refresh'}
                </button>
              </div>
              {loadingThreads ? (
                <p className="text-muted mt-16">Loading discussions...</p>
              ) : recentThreads.length === 0 ? (
                <p className="text-muted mt-16">No discussion threads yet. Create the first one.</p>
              ) : (
                <div className="recent-thread-list mt-16">
                  {recentThreads.map((thread) => (
                    <ThreadCard key={thread.threadId} thread={thread} onOpen={loadThread} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {generalError && (
          <div className="error-banner" role="alert" aria-live="polite">{generalError}</div>
        )}

        {currentThread ? (
          <>
            <div className="card thread-summary-card">
              <div className="thread-summary-top">
                <div>
                  <p className="discussion-thread-meta">Thread ID | {currentThread.threadId}</p>
                  <h2>{currentThread.topic}</h2>
                  {currentThread.objective && <p className="mt-8">{currentThread.objective}</p>}
                  {inviteLink && (
                    <p className="thread-share-copy mt-8">
                      Share this invite link with other participants:
                      <span>{inviteLink}</span>
                    </p>
                  )}
                </div>
                <div className="thread-summary-actions">
                  <button className="btn btn-outline btn-sm" type="button" onClick={() => loadThread(currentThread.threadId)}>
                    {refreshing ? 'Refreshing...' : 'Refresh Thread'}
                  </button>
                  <button className="btn btn-primary btn-sm" type="button" onClick={handleCopyInviteLink}>
                    {copied ? 'Invite Link Copied' : 'Copy Invite Link'}
                  </button>
                </div>
              </div>

              <div className="participant-list mt-16">
                {currentThread.participants.map((participant) => (
                  <span key={participant.userId} className="badge badge-purple">
                    {participant.userName}
                  </span>
                ))}
              </div>
            </div>

            <div className="discussion-thread-grid">
              <div className="card discussion-messages-card">
                <h3>Discussion Thread</h3>
                <div className="message-list mt-16">
                  {currentThread.messages?.map((threadMessage) => (
                    <article
                      key={threadMessage.messageId}
                      className={`message-item ${threadMessage.userId === localUserId ? 'own' : ''}`}
                    >
                      <div className="message-meta">
                        <strong>{threadMessage.userName}</strong>
                        <span>{new Date(threadMessage.createdAt).toLocaleString()}</span>
                      </div>
                      <p>{threadMessage.content}</p>
                    </article>
                  ))}
                </div>
              </div>

              <form className="card discussion-message-form" onSubmit={handlePostMessage} noValidate>
                <h3>Post a Message</h3>
                <div className="form-field mt-16">
                  <label htmlFor="discussion-message" className="upload-label">Your Message</label>
                  <textarea
                    id="discussion-message"
                    className="input mt-8"
                    value={message}
                    maxLength={1200}
                    rows={7}
                    onChange={(event) => {
                      const nextValue = event.target.value;
                      setMessage(nextValue);
                      messageForm.validateTouchedField('message', { message: nextValue });
                    }}
                    onBlur={() => messageForm.handleFieldBlur('message', { message })}
                    placeholder="Add a thoughtful reply that moves the discussion forward."
                    style={{ minHeight: '180px' }}
                    aria-invalid={Boolean(messageForm.errors.message)}
                    aria-describedby={messageForm.errors.message ? 'discussion-message-error' : 'discussion-message-help'}
                  />
                  <p className="field-help mt-8" id="discussion-message-help">
                    Meaningful sentence-based responses work best here too. Random text will be rejected.
                  </p>
                  {messageForm.errors.message && <p id="discussion-message-error" className="field-error" role="alert">{messageForm.errors.message}</p>}
                </div>
                <button className="btn btn-primary mt-16" type="submit" disabled={posting}>
                  {posting ? 'Sending...' : 'Post Message'}
                </button>
              </form>
            </div>
          </>
        ) : (
          <div className="card discussion-empty-state">
            <h2>No active thread selected</h2>
            <p className="mt-8">
              Create a new thread or join an existing one to start discussing with multiple participants.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
