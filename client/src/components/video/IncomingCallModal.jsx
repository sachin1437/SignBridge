import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Phone, PhoneOff } from 'lucide-react';
import { UserAvatar } from '../common/UserAvatar.jsx';
import { useCall } from '../../context/CallContext.jsx';
import { useRingtone } from '../../hooks/useRingtone.js';

export function IncomingCallModal() {
  const { incoming, acceptIncoming, rejectIncoming, phase } = useCall();
  const navigate = useNavigate();
  const acceptRef = useRef(null);
  useRingtone(Boolean(incoming));
  useEffect(() => { if (incoming) acceptRef.current?.focus(); }, [incoming]);
  useEffect(() => {
    if (!incoming) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') rejectIncoming(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [incoming, rejectIncoming]);
  if (!incoming || !['idle', 'ended'].includes(phase)) return null;

  const group = incoming.callType === 'group';
  const accept = () => { navigate('/app/call'); acceptIncoming(); };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-forest/70 p-4">
      <div role="alertdialog" aria-modal="true" aria-labelledby="incoming-title" aria-describedby="incoming-desc" className="panel w-full max-w-sm p-8 text-center">
        <UserAvatar user={incoming.caller} size="xl" className="ring-pulse rounded-full" />
        <h2 id="incoming-title" className="mt-5 text-xl font-bold">{incoming.caller.name}</h2>
        <p id="incoming-desc" className="mt-1 text-muted" role="status">{group ? 'is inviting you to a group video call' : 'is calling you on video'}</p>
        <div className="mt-8 grid grid-cols-2 gap-3">
          <button type="button" className="btn-danger min-h-[52px]" onClick={rejectIncoming}><PhoneOff size={18} aria-hidden="true" /> Decline</button>
          <button ref={acceptRef} type="button" className="btn-primary min-h-[52px]" onClick={accept}><Phone size={18} aria-hidden="true" /> Accept</button>
        </div>
      </div>
    </div>
  );
}
