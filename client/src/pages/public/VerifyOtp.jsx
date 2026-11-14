import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useDispatch } from 'react-redux';
import AuthLayout from '../../layouts/AuthLayout.jsx';
import { FormField } from '../../components/common/FormField.jsx';
import { authApi, getErrorMessage } from '../../services/api.js';
import { setUser } from '../../store/index.js';
import { otpSchema } from '../../utils/schemas.js';
import { useCooldown } from '../../hooks/useCooldown.js';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';

export default function VerifyOtp() {
  useDocumentTitle('Verify your email');
  const { state } = useLocation();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [resendAt, setResendAt] = useState(state?.resendAvailableAt);
  const cooldown = useCooldown(resendAt);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(otpSchema) });
  if (!state?.email) return <Navigate to="/register" replace />;

  const onSubmit = async ({ otp }) => {
    setError(''); setInfo('');
    try {
      const { user } = await authApi.verifyOtp({ email: state.email, otp });
      dispatch(setUser(user));
      navigate('/app', { replace: true });
    } catch (err) { setError(getErrorMessage(err)); }
  };
  const resend = async () => {
    setError(''); setInfo('');
    try { const r = await authApi.resendOtp({ email: state.email }); setResendAt(r.resendAvailableAt); setInfo('A new code is on its way.'); }
    catch (err) { setError(getErrorMessage(err)); }
  };

  return (
    <AuthLayout title="Check your email" subtitle={`We sent a 6-digit code to ${state.email}. It works for 5 minutes.`}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        {error && <p role="alert" className="rounded-md border border-danger bg-ivory px-3 py-2.5 text-sm text-danger">{error}</p>}
        {info && <p role="status" className="rounded-md border border-sage-dark bg-ivory px-3 py-2.5 text-sm">{info}</p>}
        <FormField label="Verification code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} className="input text-center font-mono text-2xl tracking-[0.5em]" error={errors.otp?.message} {...register('otp')} />
        <button type="submit" className="btn-primary w-full" disabled={isSubmitting}>{isSubmitting ? 'Checking…' : 'Verify and continue'}</button>
        <button type="button" className="btn-ghost w-full" onClick={resend} disabled={cooldown > 0}>{cooldown > 0 ? `Send a new code in ${cooldown}s` : 'Send a new code'}</button>
      </form>
    </AuthLayout>
  );
}
