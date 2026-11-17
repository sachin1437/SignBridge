import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { chatApi, friendApi, getErrorMessage } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { useCall } from '../context/CallContext.jsx';

/** Shared friend/message/call actions so every list behaves the same way. */
export function useFriendActions() {
  const toast = useToast();
  const navigate = useNavigate();
  const { startCall, phase } = useCall();
  const [busyId, setBusyId] = useState(null);

  const run = async (id, fn, okMessage) => {
    setBusyId(id);
    try {
      const res = await fn();
      if (okMessage) toast.success(okMessage);
      return res;
    } catch (err) {
      toast.error(getErrorMessage(err));
      return null;
    } finally {
      setBusyId(null);
    }
  };

  return {
    busyId,
    sendRequest: (user) => run(user.id, () => friendApi.send(user.id), `Friend request sent to @${user.username}.`),
    cancelRequest: (requestId, key = requestId) => run(key, () => friendApi.cancel(requestId), 'Request cancelled.'),
    acceptRequest: (requestId, key = requestId) => run(key, () => friendApi.accept(requestId), 'You are now friends.'),
    rejectRequest: (requestId, key = requestId) => run(key, () => friendApi.reject(requestId), 'Request removed.'),
    removeFriend: (id) => run(id, () => friendApi.remove(id), 'Friend removed.'),
    async message(friend) {
      const res = await run(friend.id, () => chatApi.open(friend.id));
      if (res) navigate(`/app/messages/${res.conversation.id}`);
    },
    async videoCall(friend) {
      if (!['idle', 'ended'].includes(phase)) { toast.error('Finish your current call first.'); return; }
      navigate('/app/call');
      await startCall([friend], 'one-to-one');
    },
  };
}
