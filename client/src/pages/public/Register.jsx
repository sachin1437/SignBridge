import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import AuthLayout from '../../layouts/AuthLayout.jsx';
import { FormField } from '../../components/common/FormField.jsx';
import { authApi, getErrorMessage, getFieldErrors } from '../../services/api.js';
import { registerSchema } from '../../utils/schemas.js';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';

export default function Register() {
  useDocumentTitle('Create account');
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const { register, handleSubmit, setError: setFieldError, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(registerSchema) });

  const onSubmit = async (values) => {
    setError('');
    try {
      const res = await authApi.register(values);
      navigate('/verify-otp', { state: { email: res.email, resendAvailableAt: res.resendAvailableAt } });
    } catch (err) {
      const fields = getFieldErrors(err);
      Object.entries(fields).forEach(([k, m]) => setFieldError(k, { message: m }));
      const code = err.response?.data?.code;
      if (code === 'EMAIL_TAKEN') setFieldError('email', { message: getErrorMessage(err) });
      else if (code === 'USERNAME_TAKEN') setFieldError('username', { message: getErrorMessage(err) });
      else setError(getErrorMessage(err));
    }
  };

  return (
    <AuthLayout title="Create your account" subtitle="We will email you a 6-digit code to confirm your address." footer={<>Already have an account? <Link to="/login" className="font-semibold text-forest underline">Sign in</Link></>}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        {error && <p role="alert" className="rounded-md border border-danger bg-ivory px-3 py-2.5 text-sm text-danger">{error}</p>}
        <FormField label="Full name" autoComplete="name" error={errors.name?.message} {...register('name')} />
        <FormField label="Username" autoComplete="username" autoCapitalize="none" hint="Friends find you by this. Letters, numbers, dots and underscores." error={errors.username?.message} {...register('username')} />
        <FormField label="Email address" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
        <FormField label="Password" type="password" autoComplete="new-password" hint="At least 8 characters with upper case, lower case and a number." error={errors.password?.message} {...register('password')} />
        <FormField label="Confirm password" type="password" autoComplete="new-password" error={errors.confirmPassword?.message} {...register('confirmPassword')} />
        <button type="submit" className="btn-primary w-full" disabled={isSubmitting}>{isSubmitting ? 'Sending code…' : 'Send verification code'}</button>
      </form>
    </AuthLayout>
  );
}
