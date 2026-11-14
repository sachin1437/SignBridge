import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import AuthLayout from '../../layouts/AuthLayout.jsx';
import { FormField } from '../../components/common/FormField.jsx';
import { authApi, getErrorMessage } from '../../services/api.js';
import { resetSchema } from '../../utils/schemas.js';
import { useToast } from '../../context/ToastContext.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';

export default function ResetPassword() {
  useDocumentTitle('Choose a new password');
  const { state } = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const [error, setError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(resetSchema) });
  if (!state?.email) return <Navigate to="/forgot-password" replace />;
  const onSubmit = async ({ otp, newPassword }) => {
    setError('');
    try { await authApi.reset({ email: state.email, otp, newPassword }); toast.success('Password updated. Sign in with your new password.'); navigate('/login', { replace: true }); }
    catch (err) { setError(getErrorMessage(err)); }
  };
  return (
    <AuthLayout title="Choose a new password" subtitle={`Enter the code we sent to ${state.email} and a new password.`} footer={<Link to="/forgot-password" className="font-semibold text-forest underline">Send a new code</Link>}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        {error && <p role="alert" className="rounded-md border border-danger bg-ivory px-3 py-2.5 text-sm text-danger">{error}</p>}
        <FormField label="Reset code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} error={errors.otp?.message} {...register('otp')} />
        <FormField label="New password" type="password" autoComplete="new-password" error={errors.newPassword?.message} {...register('newPassword')} />
        <FormField label="Confirm new password" type="password" autoComplete="new-password" error={errors.confirmPassword?.message} {...register('confirmPassword')} />
        <button type="submit" className="btn-primary w-full" disabled={isSubmitting}>{isSubmitting ? 'Saving…' : 'Update password'}</button>
      </form>
    </AuthLayout>
  );
}
