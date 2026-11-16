import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { userApi, getErrorMessage, getErrorCode } from '../../services/api.js';
import { FormField } from '../../components/common/FormField.jsx';
import { UserAvatar } from '../../components/common/UserAvatar.jsx';
import { profileSchema } from '../../utils/schemas.js';
import { setUser } from '../../store/index.js';
import { useToast } from '../../context/ToastContext.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';

export default function EditProfile() {
  useDocumentTitle('Edit profile');
  const user = useSelector((s) => s.auth.user);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const toast = useToast();
  const fileRef = useRef(null);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const [fileError, setFileError] = useState('');
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(profileSchema), defaultValues: { name: user.name, username: user.username, bio: user.bio },
  });
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  const onFile = (e) => {
    const f = e.target.files?.[0];
    setFileError('');
    if (!f) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) return setFileError('Use a JPEG, PNG or WebP image.');
    if (f.size > 2 * 1024 * 1024) return setFileError('Image must be 2 MB or smaller.');
    setFile(f); setRemoveAvatar(false); setPreview(URL.createObjectURL(f));
  };

  const onSubmit = async (values) => {
    const body = new FormData();
    body.append('name', values.name); body.append('username', values.username); body.append('bio', values.bio ?? '');
    if (file) body.append('avatar', file);
    else if (removeAvatar) body.append('removeAvatar', 'true');
    try {
      const res = await userApi.update(body);
      dispatch(setUser(res.user));
      toast.success('Profile saved.');
      navigate('/app/profile');
    } catch (err) {
      if (getErrorCode(err) === 'USERNAME_TAKEN') setError('username', { message: getErrorMessage(err) });
      else toast.error(getErrorMessage(err));
    }
  };

  const shown = removeAvatar ? { ...user, profilePicture: '' } : preview ? { ...user, profilePicture: preview } : user;
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-3xl font-extrabold">Edit profile</h1>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="panel mt-6 space-y-5 p-6">
        <div className="flex flex-wrap items-center gap-4">
          <UserAvatar user={shown} size="xl" />
          <div>
            <input ref={fileRef} id="avatar" type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={onFile} />
            <label htmlFor="avatar" className="btn-ghost cursor-pointer focus-within:outline">Choose photo</label>
            {(user.profilePicture || file) && <button type="button" className="btn-ghost ml-2" onClick={() => { setFile(null); setPreview(''); setRemoveAvatar(true); if (fileRef.current) fileRef.current.value = ''; }}>Remove</button>}
            <p className="mt-2 text-sm text-muted">JPEG, PNG or WebP, up to 2 MB.</p>
            {fileError && <p role="alert" className="field-error">{fileError}</p>}
          </div>
        </div>
        <FormField label="Full name" error={errors.name?.message} {...register('name')} />
        <FormField label="Username" autoCapitalize="none" error={errors.username?.message} {...register('username')} />
        <div>
          <label htmlFor="bio" className="label">Bio</label>
          <textarea id="bio" rows={3} maxLength={200} className="input py-2.5" aria-invalid={errors.bio ? 'true' : 'false'} {...register('bio')} />
          {errors.bio && <p className="field-error">{errors.bio.message}</p>}
        </div>
        <div className="flex justify-end gap-3">
          <button type="button" className="btn-ghost" onClick={() => navigate('/app/profile')}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={isSubmitting}>{isSubmitting ? 'Saving…' : 'Save changes'}</button>
        </div>
      </form>
    </div>
  );
}
