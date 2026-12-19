import { Monitor, Moon, Sun } from 'lucide-react';
import { useState } from 'react';
import Button from '../components/common/Button.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';
import FormField from '../components/common/FormField.jsx';
import PageHeader from '../components/common/PageHeader.jsx';
import Panel from '../components/common/Panel.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useForm } from '../hooks/useForm.js';
import { useTheme } from '../hooks/useTheme.js';
import { changePassword } from '../services/authService.js';
import { ROLE_LABELS } from '../utils/constants.js';
import { validatePasswordChange, validateProfile } from '../utils/validation.js';

const THEMES = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'Same as device', icon: Monitor },
];
const NO_PASSWORDS = { currentPassword: '', newPassword: '', confirmPassword: '' };

// A form that says when it has been saved, until something in it changes.
function SettingsForm({ form, isSaved, onEdit, submitLabel, children }) {
  return (
    <form className="form" onSubmit={form.handleSubmit} onChange={onEdit} noValidate>
      {form.submitError && <ErrorMessage message={form.submitError} />}
      {children}
      <div className="form__actions">
        <span className="form__saved" role="status">
          {isSaved && 'Saved'}
        </span>
        <Button type="submit" isLoading={form.isSubmitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

function ProfileForm() {
  const { user, updateProfile } = useAuth();
  const [isSaved, setIsSaved] = useState(false);
  const form = useForm({
    initialValues: { name: user.name },
    validate: validateProfile,
    async onSubmit(values) {
      await updateProfile(values);
      setIsSaved(true);
    },
  });

  return (
    <Panel title="Profile">
      <SettingsForm
        form={form}
        isSaved={isSaved}
        onEdit={() => setIsSaved(false)}
        submitLabel="Save profile"
      >
        <FormField label="Full name" autoComplete="name" {...form.field('name')} />
        <FormField label="Email" value={user.email} readOnly hint="The email cannot be changed" />
        <FormField label="Role" value={ROLE_LABELS[user.role]} readOnly />
      </SettingsForm>
    </Panel>
  );
}

function PasswordForm() {
  const [isSaved, setIsSaved] = useState(false);
  const form = useForm({
    initialValues: NO_PASSWORDS,
    validate: validatePasswordChange,
    async onSubmit(values) {
      await changePassword(values);
      form.reset();
      setIsSaved(true);
    },
  });
  const password = { type: 'password', autoComplete: 'new-password' };

  return (
    <Panel title="Password">
      <SettingsForm
        form={form}
        isSaved={isSaved}
        onEdit={() => setIsSaved(false)}
        submitLabel="Change password"
      >
        <FormField
          label="Current password"
          type="password"
          autoComplete="current-password"
          {...form.field('currentPassword')}
        />
        <FormField
          label="New password"
          hint="At least 8 characters, with a letter and a number"
          {...password}
          {...form.field('newPassword')}
        />
        <FormField
          label="Confirm new password"
          hint="You will be logged out on all other devices"
          {...password}
          {...form.field('confirmPassword')}
        />
      </SettingsForm>
    </Panel>
  );
}

function Appearance() {
  const { preference, setPreference } = useTheme();
  return (
    <Panel title="Appearance">
      <fieldset className="theme-options">
        <legend className="visually-hidden">Theme</legend>
        {THEMES.map(({ value, label, icon: Icon }) => (
          <label key={value} className="theme-option">
            <input
              type="radio"
              name="theme"
              value={value}
              checked={preference === value}
              onChange={() => setPreference(value)}
            />
            <Icon size={18} aria-hidden="true" />
            {label}
          </label>
        ))}
      </fieldset>
    </Panel>
  );
}

export default function Settings() {
  return (
    <>
      <PageHeader title="Settings" subtitle="Your account and how SupportDesk looks" />
      <div className="stack">
        <div className="panel-grid">
          <ProfileForm />
          <PasswordForm />
        </div>
        <Appearance />
      </div>
    </>
  );
}
