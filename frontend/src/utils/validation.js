// Instant feedback for the user. The backend repeats every check, because this can be bypassed.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function checkEmail(value) {
  if (!value.trim()) return 'Enter your email';
  return EMAIL.test(value.trim()) ? null : 'Enter a valid email';
}

function checkNewPassword(value) {
  if (value.length < 8) return 'Must be at least 8 characters';
  if (!/[a-z]/i.test(value) || !/\d/.test(value)) return 'Must contain a letter and a number';
  return new TextEncoder().encode(value).length > 72 ? 'Must be at most 72 bytes' : null;
}

function checkLength(value, min, max) {
  const { length } = value.trim();
  if (length < min) return `Must be at least ${min} characters`;
  return length > max ? `Must be at most ${max} characters` : null;
}

// Keeps only the fields that have a problem.
function collect(checks) {
  return Object.fromEntries(Object.entries(checks).filter(([, message]) => message));
}

export const validateLogin = ({ email, password }) =>
  collect({ email: checkEmail(email), password: password ? null : 'Enter your password' });

export const validateRegistration = ({ name, email, password, confirmPassword }) =>
  collect({
    name: checkLength(name, 2, 80),
    email: checkEmail(email),
    password: checkNewPassword(password),
    confirmPassword: password === confirmPassword ? null : 'The passwords do not match',
  });

export const validateTicket = ({ title, description, category }) =>
  collect({
    title: checkLength(title, 5, 120),
    description: checkLength(description, 10, 5000),
    category: category ? null : 'Choose a category',
  });

export const validateComment = ({ message }) =>
  collect({ message: message.trim() ? checkLength(message, 1, 2000) : 'Write a message' });
