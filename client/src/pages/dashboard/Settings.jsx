import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { authApi, userApi, getErrorMessage } from '../../services/api.js';
import { clearUser, setUser } from '../../store/index.js';
import { FormField } from '../../components/common/FormField.jsx';
import { PositioningGuide, FramingGuide } from '../../components/video/PositioningGuide.jsx';
import { changePasswordSchema } from '../../utils/schemas.js';
import { useToast } from '../../context/ToastContext.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { CALL_ERRORS } from '../../constants/index.js';

function CameraCheck() {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [on, setOn] = useState(false);
  const [err, setErr] = useState('');
  const [guide, setGuide] = useState(true);
  const stop = () => { streamRef.current?.getTracks().forEach((t) => t.stop()); streamRef.current = null; if (videoRef.current) videoRef.current.srcObject = null; setOn(false); };
  const start = async () => {
    setErr('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } } });
      streamRef.current = stream; videoRef.current.srcObject = stream; setOn(true);
    } catch (e) { setErr(CALL_ERRORS[e.name] || 'Could not open the camera.'); }
  };
  useEffect(() => stop, []);
  return (
    <section className="panel p-6" aria-labelledby="cam-check">
      <h2 id="cam-check" className="text-lg font-bold">Camera check</h2>
      <p className="mt-1 text-sm text-muted">Test your framing before a call. The camera turns off when you leave this page.</p>
      <div className="relative mt-4 aspect-video overflow-hidden rounded-lg bg-forest">
        <video ref={videoRef} autoPlay playsInline muted aria-label="Your camera preview" className={`h-full w-full -scale-x-100 object-contain ${on ? '' : 'invisible'}`} />
        {on && guide && <FramingGuide />}
        {!on && <p className="absolute inset-0 flex items-center justify-center px-6 text-center text-paper/80">Camera is off.</p>}
      </div>
      {err && <p role="alert" className="field-error">{err}</p>}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="button" className={on ? 'btn-ghost' : 'btn-primary'} onClick={on ? stop : start}>{on ? 'Turn camera off' : 'Turn camera on'}</button>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5 accent-forest" checked={guide} onChange={(e) => setGuide(e.target.checked)} /> Show framing guide</label>
        <PositioningGuide />
      </div>
    </section>
  );
}

export default function Settings() {
  useDocumentTitle('Settings');
  const user = useSelector((s) => s.auth.user);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const toast = useToast();
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(changePasswordSchema) });

  const setting = (key) => async (e) => {
    try { const r = await userApi.settings({ [key]: e.target.checked }); dispatch(setUser(r.user)); toast.success('Saved.'); }
    catch (err) { toast.error(getErrorMessage(err)); }
  };
  const changePassword = async ({ currentPassword, newPassword }) => {
    try { await userApi.password({ currentPassword, newPassword }); toast.success('Password updated. Other devices were signed out.'); reset(); }
    catch (err) { toast.error(getErrorMessage(err)); }
  };
  const logout = async () => { try { await authApi.logout(); } finally { dispatch(clearUser()); navigate('/login', { replace: true }); } };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-3xl font-extrabold">Settings</h1>
      <section className="panel p-6" aria-labelledby="privacy">
        <h2 id="privacy" className="text-lg font-bold">Privacy</h2>
        <div className="mt-3 space-y-1">
          <label className="flex min-h-[44px] items-center gap-3"><input type="checkbox" className="h-5 w-5 accent-forest" checked={user.settings.showOnlineStatus} onChange={setting('showOnlineStatus')} /> Show friends when I am online</label>
          <label className="flex min-h-[44px] items-center gap-3"><input type="checkbox" className="h-5 w-5 accent-forest" checked={user.settings.showLastSeen} onChange={setting('showLastSeen')} /> Show friends when I was last seen</label>
        </div>
        <p className="mt-2 text-sm text-muted">If you hide your status, friends see you as offline. Their call button stays off, but you can still message each other.</p>
      </section>
      <CameraCheck />
      <form onSubmit={handleSubmit(changePassword)} noValidate className="panel space-y-4 p-6" aria-labelledby="pw">
        <h2 id="pw" className="text-lg font-bold">Change password</h2>
        <FormField label="Current password" type="password" autoComplete="current-password" error={errors.currentPassword?.message} {...register('currentPassword')} />
        <FormField label="New password" type="password" autoComplete="new-password" error={errors.newPassword?.message} {...register('newPassword')} />
        <FormField label="Confirm new password" type="password" autoComplete="new-password" error={errors.confirmPassword?.message} {...register('confirmPassword')} />
        <button type="submit" className="btn-primary" disabled={isSubmitting}>{isSubmitting ? 'Saving…' : 'Update password'}</button>
      </form>
      <section className="panel p-6"><h2 className="text-lg font-bold">Sign out</h2><p className="mt-1 text-sm text-muted">You will need to sign in again on this device.</p><button type="button" className="btn-ghost mt-4" onClick={logout}>Log out</button></section>
    </div>
  );
}
