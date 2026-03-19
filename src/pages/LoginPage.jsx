import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { continueAsGuest, loginUser, signupUser } from '../api';
import { useFormValidation } from '../hooks/useFormValidation';
import { useApp } from '../context/useApp';
import {
  VALIDATION_LIMITS,
  normalizeText,
  validateDisplayName,
  validateEmail,
  validatePassword,
} from '../utils/validation';
import './LoginPage.css';

export default function LoginPage() {
  const { login, isAuthenticated, authReady } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const redirectPath = useMemo(() => location.state?.from?.pathname || '/upload', [location.state]);
  const formValues = { email, name, password };
  const validators = {
    ...(mode === 'signup' ? { name: (value) => validateDisplayName(value) } : {}),
    email: (value) => validateEmail(value),
    password: (value) => validatePassword(value),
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

  useEffect(() => {
    if (authReady && isAuthenticated) {
      navigate(redirectPath, { replace: true });
    }
  }, [authReady, isAuthenticated, navigate, redirectPath]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = validateForm(formValues);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setLoading(true);
    resetErrors();
    try {
      const auth = mode === 'signup'
        ? await signupUser({
          name: normalizeText(name),
          email: normalizeText(email).toLowerCase(),
          password,
        })
        : await loginUser({
          email: normalizeText(email).toLowerCase(),
          password,
        });
      login(auth);
      navigate(redirectPath, { replace: true });
    } catch (submitError) {
      setErrors({ form: submitError.message || 'Authentication failed. Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  const handleGuest = async () => {
    const guestName = normalizeText(name);
    if (guestName) {
      const nameError = validateDisplayName(guestName);
      if (nameError) {
        setFieldError('name', nameError);
        return;
      }
    }

    setLoading(true);
    resetErrors();
    try {
      const auth = await continueAsGuest(guestName ? { name: guestName } : {});
      login(auth);
      navigate(redirectPath, { replace: true });
    } catch (guestError) {
      setErrors({ form: guestError.message || 'Unable to continue as guest right now.' });
    } finally {
      setLoading(false);
    }
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    resetErrors();
  };

  return (
    <div className="page login-bg">
      <div className="login-wrap animate-fadeInUp">
        <div className="login-card card">
          <div className="text-center mb-24">
            <span className="login-logo" aria-hidden="true">IC</span>
            <h2 className="mt-8 mb-4">InterviewCoach</h2>
            <p className="text-secondary login-subtitle">
              {mode === 'login' ? 'Welcome back. Sign in to continue.' : 'Create your free account.'}
            </p>
          </div>

          <div className="login-toggle" role="tablist" aria-label="Authentication mode">
            <button
              className={`toggle-btn ${mode === 'login' ? 'active' : ''}`}
              onClick={() => switchMode('login')}
              id="tab-login"
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
            >
              Sign In
            </button>
            <button
              className={`toggle-btn ${mode === 'signup' ? 'active' : ''}`}
              onClick={() => switchMode('signup')}
              id="tab-signup"
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
            >
              Sign Up
            </button>
          </div>

          <form onSubmit={handleSubmit} className="login-form" noValidate>
            {mode === 'signup' && (
              <div className="form-field">
                <label htmlFor="name-input" className="field-label">Name</label>
                <input
                  id="name-input"
                  className="input"
                  placeholder="Your full name"
                  value={name}
                  maxLength={VALIDATION_LIMITS.displayNameMax}
                  autoComplete="name"
                  onChange={(event) => {
                    const nextValue = event.target.value;
                    setName(nextValue);
                    validateTouchedField('name', { ...formValues, name: nextValue });
                  }}
                  onBlur={() => handleFieldBlur('name', { ...formValues, name })}
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? 'name-error' : 'name-help'}
                />
                <p id="name-help" className="field-help">Use your actual name so discussion threads and history stay readable.</p>
                {errors.name && <p id="name-error" className="field-error" role="alert">{errors.name}</p>}
              </div>
            )}

            <div className="form-field">
              <label htmlFor="email-input" className="field-label">Email</label>
              <input
                id="email-input"
                className="input"
                type="email"
                inputMode="email"
                placeholder="you@example.com"
                value={email}
                required
                maxLength={VALIDATION_LIMITS.emailMax}
                autoComplete="email"
                spellCheck="false"
                onChange={(event) => {
                  const nextValue = event.target.value;
                  setEmail(nextValue);
                  validateTouchedField('email', { ...formValues, email: nextValue });
                }}
                onBlur={() => handleFieldBlur('email', { ...formValues, email })}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'email-error' : 'email-help'}
              />
              <p id="email-help" className="field-help">Use a valid email address so your profile looks realistic.</p>
              {errors.email && <p id="email-error" className="field-error" role="alert">{errors.email}</p>}
            </div>

            <div className="form-field">
              <label htmlFor="password-input" className="field-label">Password</label>
              <input
                id="password-input"
                className="input"
                type="password"
                placeholder="At least 8 characters"
                value={password}
                required
                minLength={VALIDATION_LIMITS.passwordMin}
                maxLength={VALIDATION_LIMITS.passwordMax}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                onChange={(event) => {
                  const nextValue = event.target.value;
                  setPassword(nextValue);
                  validateTouchedField('password', { ...formValues, password: nextValue });
                }}
                onBlur={() => handleFieldBlur('password', { ...formValues, password })}
                aria-invalid={Boolean(errors.password)}
                aria-describedby={errors.password ? 'password-error' : 'password-help'}
              />
              <p id="password-help" className="field-help">Include at least one letter and one number.</p>
              {errors.password && <p id="password-error" className="field-error" role="alert">{errors.password}</p>}
            </div>

            {errors.form && <p className="field-error" role="alert">{errors.form}</p>}

            <button
              type="submit"
              className="btn btn-primary w-full"
              disabled={loading}
              id="auth-submit-btn"
            >
              {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>

          <div className="divider-or"><span>or</span></div>

          <button className="btn btn-outline w-full" onClick={handleGuest} id="guest-btn" type="button" disabled={loading}>
            Continue as Guest
          </button>

          <p className="text-center mt-16 legal-copy">
            By continuing, you agree to our <Link to="/terms" className="text-accent">Terms</Link> and <Link to="/privacy" className="text-accent">Privacy Policy</Link>.
          </p>
        </div>
      </div>
    </div>
  );
}
