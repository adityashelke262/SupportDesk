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

// customerId exists only in the form that staff use.
export const validateTicket = ({ title, description, category, customerId }) =>
  collect({
    customerId: customerId === '' ? 'Choose a customer' : null,
    title: checkLength(title, 5, 120),
    description: checkLength(description, 10, 5000),
    category: category ? null : 'Choose a category',
  });

export const validateProfile = ({ name }) => collect({ name: checkLength(name, 2, 80) });

export const validatePasswordChange = ({ currentPassword, newPassword, confirmPassword }) =>
  collect({
    currentPassword: currentPassword ? null : 'Enter your current password',
    newPassword: checkNewPassword(newPassword),
    confirmPassword: newPassword === confirmPassword ? null : 'The passwords do not match',
  });

function checkHours(value) {
  const hours = Number(value);
  return Number.isInteger(hours) && hours >= 1 && hours <= 720
    ? null
    : 'Enter whole hours from 1 to 720';
}

export const validateSla = ({ responseHours, resolutionHours }) =>
  collect({
    responseHours: checkHours(responseHours),
    resolutionHours:
      checkHours(resolutionHours) ??
      (Number(resolutionHours) < Number(responseHours)
        ? 'Must not be shorter than the response time'
        : null),
  });

export const validateComment = ({ message }) =>
  collect({ message: message.trim() ? checkLength(message, 1, 2000) : 'Write a message' });
