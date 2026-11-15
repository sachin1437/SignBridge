import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import AuthLayout from '../../layouts/AuthLayout.jsx';
import { FormField } from '../../components/common/FormField.jsx';
import { authApi, getErrorMessage } from '../../services/api.js';
import { forgotSchema } from '../../utils/schemas.js';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';

export default function ForgotPassword() {
  useDocumentTitle('Forgot password');
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(forgotSchema) });
  const onSubmit = async (values) => {
    setError('');
    try { await authApi.forgot(values); navigate('/reset-password', { state: { email: values.email.toLowerCase() } }); }
    catch (err) { setError(getErrorMessage(err)); }
  };
  return (
    <AuthLayout title="Reset your password" subtitle="Enter your email. If an account exists, we will send a 6-digit code." footer={<Link to="/login" className="font-semibold text-forest underline">Back to sign in</Link>}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        {error && <p role="alert" className="rounded-md border border-danger bg-ivory px-3 py-2.5 text-sm text-danger">{error}</p>}
        <FormField label="Email address" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
        <button type="submit" className="btn-primary w-full" disabled={isSubmitting}>{isSubmitting ? 'Sending…' : 'Send reset code'}</button>
      </form>
    </AuthLayout>
  );
}
