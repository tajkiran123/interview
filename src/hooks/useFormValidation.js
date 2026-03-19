import { useCallback, useState } from 'react';
import { collectErrors } from '../utils/validation';

function updateFieldErrorState(previous, field, error) {
  const current = previous[field] || '';
  if (current === error) {
    return previous;
  }

  const next = { ...previous };
  if (error) {
    next[field] = error;
  } else {
    delete next[field];
  }
  return next;
}

export function useFormValidation(validators) {
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  const validateField = useCallback((field, values) => {
    const validator = validators[field];
    const error = validator ? validator(values[field], values) || '' : '';
    setErrors((previous) => updateFieldErrorState(previous, field, error));
    return error;
  }, [validators]);

  const handleFieldBlur = useCallback((field, values) => {
    setTouched((previous) => (previous[field] ? previous : { ...previous, [field]: true }));
    return validateField(field, values);
  }, [validateField]);

  const validateTouchedField = useCallback((field, values) => {
    if (!touched[field]) {
      return '';
    }
    return validateField(field, values);
  }, [touched, validateField]);

  const clearFieldError = useCallback((field) => {
    setErrors((previous) => {
      if (!previous[field]) {
        return previous;
      }
      const next = { ...previous };
      delete next[field];
      return next;
    });
  }, []);

  const setFieldError = useCallback((field, message) => {
    setTouched((previous) => ({ ...previous, [field]: true }));
    setErrors((previous) => updateFieldErrorState(previous, field, message));
  }, []);

  const validateForm = useCallback((values) => {
    const nextTouched = Object.fromEntries(Object.keys(validators).map((field) => [field, true]));
    const nextErrors = collectErrors(
      Object.fromEntries(
        Object.keys(validators).map((field) => {
          const validator = validators[field];
          return [field, validator ? validator(values[field], values) || '' : ''];
        }),
      ),
    );

    setTouched((previous) => ({ ...previous, ...nextTouched }));
    setErrors((previous) => {
      const preservedFormError = previous.form ? { form: previous.form } : {};
      return { ...nextErrors, ...preservedFormError };
    });

    return nextErrors;
  }, [validators]);

  const resetErrors = useCallback(() => {
    setErrors({});
    setTouched({});
  }, []);

  const setFormError = useCallback((message) => {
    setErrors((previous) => ({ ...previous, form: message }));
  }, []);

  const clearFormError = useCallback(() => {
    setErrors((previous) => {
      if (!previous.form) {
        return previous;
      }
      const next = { ...previous };
      delete next.form;
      return next;
    });
  }, []);

  return {
    clearFieldError,
    clearFormError,
    errors,
    handleFieldBlur,
    resetErrors,
    setErrors,
    setFieldError,
    setFormError,
    touched,
    validateField,
    validateForm,
    validateTouchedField,
  };
}
