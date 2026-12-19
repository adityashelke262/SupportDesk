import { useState } from 'react';

// Holds form values and errors. Server-side field errors appear next to the same inputs.
export function useForm({ initialValues, validate, onSubmit }) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleChange({ target: { name, value } }) {
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) return;

    const problems = validate(values);
    setErrors(problems);
    setSubmitError(null);
    const [firstProblem] = Object.keys(problems);
    if (firstProblem) {
      event.currentTarget.elements[firstProblem]?.focus();
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(values);
    } catch (error) {
      const details = error.details ?? [];
      setErrors(Object.fromEntries(details.map(({ field, message }) => [field, message])));
      setSubmitError(error.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  // Everything an input needs, so forms can write {...field('email')}.
  const field = (name) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: handleChange,
  });
  const reset = () => setValues(initialValues);

  return { field, handleSubmit, submitError, isSubmitting, reset };
}
