import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useDispatch } from 'react-redux';
import AuthLayout from '../../layouts/AuthLayout.jsx';
import { FormField } from '../../components/common/FormField.jsx';
import { authApi, getErrorMessage } from '../../services/api.js';
import { setUser } from '../../store/index.js';
import { loginSchema } from '../../utils/schemas.js';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';

export default function Login() {
  useDocumentTitle('Sign in');
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (values) => {
    setError('');
    try {
      const { user } = await authApi.login(values);
      dispatch(setUser(user));
      navigate(location.state?.from || '/app', { replace: true });
    } catch (err) { setError(getErrorMessage(err)); }
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to talk with your friends." footer={<>New to SignBridge? <Link to="/register" className="font-semibold text-forest underline">Create an account</Link></>}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        {error && <p role="alert" className="rounded-md border border-danger bg-ivory px-3 py-2.5 text-sm text-danger">{error}</p>}
        <FormField label="Email or username" autoComplete="username" error={errors.identifier?.message} {...register('identifier')} />
        <FormField label="Password" type="password" autoComplete="current-password" error={errors.password?.message} {...register('password')} />
        <div className="text-right"><Link to="/forgot-password" className="text-sm font-medium underline">Forgot your password?</Link></div>
        <button type="submit" className="btn-primary w-full" disabled={isSubmitting}>{isSubmitting ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </AuthLayout>
  );
}
