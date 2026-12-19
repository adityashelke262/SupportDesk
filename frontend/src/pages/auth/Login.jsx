import { Link, useLocation } from 'react-router-dom';
import Button from '../../components/common/Button.jsx';
import ErrorMessage from '../../components/common/ErrorMessage.jsx';
import FormField from '../../components/common/FormField.jsx';
import AuthLayout from '../../components/layout/AuthLayout.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { useForm } from '../../hooks/useForm.js';
import { validateLogin } from '../../utils/validation.js';

export default function Login() {
  const { login } = useAuth();
  const { state } = useLocation();
  // GuestRoute redirects as soon as login sets the user.
  const { field, handleSubmit, submitError, isSubmitting } = useForm({
    initialValues: { email: '', password: '' },
    validate: validateLogin,
    onSubmit: login,
  });

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Log in to your account"
      footer={
        <>
          New here?{' '}
          <Link to="/register" state={state} className="text-link">
            Create an account
          </Link>
        </>
      }
    >
      <form className="form" onSubmit={handleSubmit} noValidate>
        {submitError && <ErrorMessage message={submitError} />}
        <FormField label="Email" type="email" autoComplete="email" {...field('email')} />
        <FormField
          label="Password"
          type="password"
          autoComplete="current-password"
          {...field('password')}
        />
        <Button type="submit" isLoading={isSubmitting}>
          Log in
        </Button>
      </form>
    </AuthLayout>
  );
}
