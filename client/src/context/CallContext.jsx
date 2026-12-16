import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { callApi } from '../services/api.js';
import { emitAsync } from '../services/socket.js';
import { MeshTransport } from '../webrtc/MeshTransport.js';
import { getRecognitionProvider } from '../ai/RecognitionProvider.js';
import { buildSentence } from '../ai/sentence.js';
import { speakText } from '../ai/speech.js';
import { CALL_ERRORS, QUALITY_PRESETS } from '../constants/index.js';
import { useSocket } from './SocketContext.jsx';
import { useToast } from './ToastContext.jsx';

const CallContext = createContext(null);
export const useCall = () => useContext(CallContext);

// Signs signed close together become one sentence once this much quiet time passes (or six signs are collected).
const SENTENCE_PAUSE_MS = 2000;
const MAX_DRAFT_WORDS = 6;

const isFree = (phase) => phase === 'idle' || phase === 'ended';
const mediaErrorMessage = (err) => CALL_ERRORS[err?.name] || err?.message || 'Could not start your camera.';

function videoConstraints({ quality, deviceId, facing }) {
  const p = QUALITY_PRESETS[quality];
  return {
    width: { ideal: p.width }, height: { ideal: p.height }, frameRate: { ideal: p.frameRate },
    ...(deviceId ? { deviceId: { exact: deviceId } } : { facingMode: facing }),
  };
}

export function CallProvider({ children }) {
  const { socket } = useSocket();
  const toast = useToast();
  const me = useSelector((s) => s.auth.user);

  const [phase, setPhase] = useState('idle'); // idle | preparing | ringing | connecting | connected | ended
  const [callInfo, setCallInfo] = useState(null);
  const [peers, setPeers] = useState({});
  const [incoming, setIncoming] = useState(null);
  const [localStream, setLocalStream] = useState(null);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [error, setError] = useState('');
  const [endReason, setEndReason] = useState('');
  const [devices, setDevices] = useState({ video: [], audio: [] });
  const [quality, setQualityState] = useState('clarity');
  const [facing, setFacing] = useState('user');
  const [maxParticipants, setMaxParticipants] = useState(4);
  const [captions, setCaptions] = useState([]); // last few recognised signs, yours and theirs
  const [aiStatus, setAiStatus] = useState('off'); // off | loading | ready | error
  const [aiError, setAiError] = useState('');
  const [speakOn, setSpeakOn] = useState(true);
  const [draft, setDraft] = useState([]); // signs collected so far for the sentence being built

  const transportRef = useRef(null);
  const streamRef = useRef(null);
  const callIdRef = useRef(null);
  const phaseRef = useRef('idle');
  const selectedRef = useRef({ video: '', audio: '' });
  const peersRef = useRef({});
  const speakRef = useRef(true);
  const resultRef = useRef(null);
  const draftRef = useRef([]);
  const draftTimer = useRef(null);
  const flushRef = useRef(() => {});
  phaseRef.current = phase;
  peersRef.current = peers;

  const addCaption = useCallback((entry) => {
    setCaptions((list) => [...list, { id: `${entry.userId}-${entry.ts}`, ...entry }].slice(-4));
  }, []);

  // Speaks what the other person signed, on this device only.
  const speak = useCallback((text) => {
    if (speakRef.current) speakText(text);
  }, []);

  // Turns the collected signs into one sentence, shows it, and sends it to the others in the call.
  const flushDraft = useCallback(() => {
    clearTimeout(draftTimer.current);
    draftTimer.current = null;
    const words = draftRef.current;
    draftRef.current = [];
    setDraft([]);
    const text = buildSentence(words);
    if (!text) return;
    addCaption({ userId: me.id, name: 'You', mine: true, text, ts: Date.now() });
    if (callIdRef.current) socket?.emit('caption:send', { callId: callIdRef.current, text });
  }, [addCaption, me?.id, socket]);
  flushRef.current = flushDraft;

  const toggleSpeak = useCallback(() => {
    speakRef.current = !speakRef.current;
    setSpeakOn(speakRef.current);
    if (!speakRef.current) window.speechSynthesis?.cancel();
  }, []);

  const refreshDevices = useCallback(async () => {
    try {
      const list = await navigator.mediaDevices.enumerateDevices();
      setDevices({ video: list.filter((d) => d.kind === 'videoinput'), audio: list.filter((d) => d.kind === 'audioinput') });
    } catch { /* ignore */ }
  }, []);

  const stopMedia = useCallback(() => {
    getRecognitionProvider().stop?.();
    window.speechSynthesis?.cancel();
    clearTimeout(draftTimer.current);
    draftRef.current = [];
    setDraft([]);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setLocalStream(null);
    setAiStatus('off'); setAiError(''); setCaptions([]);
  }, []);

  const cleanup = useCallback((reason = 'ended', message = '') => {
    transportRef.current?.closeAll();
    transportRef.current = null;
    stopMedia();
    callIdRef.current = null;
    setPeers({});
    setEndReason(reason);
    if (message) setError(message);
    setPhase((p) => (p === 'idle' ? 'idle' : 'ended'));
  }, [stopMedia]);

  const resetCall = useCallback(() => {
    setPhase('idle'); setCallInfo(null); setError(''); setEndReason(''); setPeers({});
  }, []);

  const acquireMedia = useCallback(async () => {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: videoConstraints({ quality, deviceId: selectedRef.current.video, facing }),
      audio: { echoCancellation: true, noiseSuppression: true, ...(selectedRef.current.audio ? { deviceId: { exact: selectedRef.current.audio } } : {}) },
    });
    stream.getVideoTracks().forEach((t) => { t.contentHint = 'motion'; }); // keep frame rate high for hand movement
    streamRef.current = stream;
    setLocalStream(stream);
    setMicOn(true); setCamOn(true);
    refreshDevices();
    return stream;
  }, [quality, facing, refreshDevices]);

  const setPeer = useCallback((userId, patch) => {
    setPeers((p) => (p[userId] || patch.user ? { ...p, [userId]: { ...p[userId], ...patch } } : p));
  }, []);

  const buildTransport = useCallback((iceServers) => {
    const transport = new MeshTransport({
      selfId: me.id,
      iceServers,
      getLocalStream: () => streamRef.current,
      send: (event, payload) => socket?.emit(event, { callId: callIdRef.current, ...payload }),
      onRemoteStream: (userId, stream) => setPeer(userId, { stream }),
      onPeerState: (userId, state) => setPeer(userId, { state }),
    });
    transportRef.current = transport;
    return transport;
  }, [me?.id, socket, setPeer]);

  // ---- derived call phase ----
  useEffect(() => {
    const states = Object.values(peers).map((p) => p.state);
    if (['ringing', 'connecting'].includes(phase) && states.includes('connected')) setPhase('connected');
    else if (phase === 'ringing' && states.includes('connecting')) setPhase('connecting');
  }, [peers, phase]);

  // ---- socket listeners ----
  useEffect(() => {
    if (!socket) return undefined;
    const onIncoming = (c) => { if (isFree(phaseRef.current)) setIncoming(c); };
    const onDismiss = ({ callId }) => setIncoming((i) => (i?.callId === callId ? null : i));
    const onSignal = (event) => (p) => { if (p.callId === callIdRef.current) transportRef.current?.handleSignal(event, p).catch((e) => console.warn(event, e)); };
    const onJoined = ({ callId, user }) => { if (callId === callIdRef.current) setPeer(user.id, { user, state: 'connecting' }); };
    const onLeft = ({ callId, userId }) => {
      if (callId !== callIdRef.current) return;
      transportRef.current?.closePeer(userId);
      setPeers((p) => { const { [userId]: gone, ...rest } = p; if (gone?.user) toast.toast(`${gone.user.name} left the call.`); return rest; });
    };
    const onRejected = ({ callId, userId }) => { if (callId === callIdRef.current) setPeer(userId, { state: 'declined' }); };
    const onMissed = ({ callId, userId }) => { if (callId === callIdRef.current) setPeer(userId, { state: 'missed' }); };
    const onEnded = ({ callId, reason }) => { if (callId === callIdRef.current) cleanup(reason); };
    const onBusy = () => toast.toast('They are on another call.');
    const onCaption = ({ callId, from, text }) => {
      if (callId !== callIdRef.current || !text) return;
      addCaption({ userId: from, name: peersRef.current[from]?.user?.name ?? 'Participant', text, ts: Date.now() });
      speak(text);
    };
    const onConnect = () => {
      if (!callIdRef.current) return;
      emitAsync(socket, 'call:rejoin', { callId: callIdRef.current }).catch(() => cleanup('connection-lost', 'The call ended because your connection dropped.'));
    };
    const offer = onSignal('webrtc:offer'); const answer = onSignal('webrtc:answer'); const ice = onSignal('webrtc:ice-candidate');
    socket.on('call:incoming', onIncoming); socket.on('call:dismiss', onDismiss);
    socket.on('webrtc:offer', offer); socket.on('webrtc:answer', answer); socket.on('webrtc:ice-candidate', ice);
    socket.on('group:participant:joined', onJoined); socket.on('group:participant:left', onLeft);
    socket.on('call:rejected', onRejected); socket.on('call:missed', onMissed); socket.on('call:ended', onEnded);
    socket.on('call:busy', onBusy); socket.on('connect', onConnect); socket.on('caption:recv', onCaption);
    return () => {
      socket.off('call:incoming', onIncoming); socket.off('call:dismiss', onDismiss);
      socket.off('webrtc:offer', offer); socket.off('webrtc:answer', answer); socket.off('webrtc:ice-candidate', ice);
      socket.off('group:participant:joined', onJoined); socket.off('group:participant:left', onLeft);
      socket.off('call:rejected', onRejected); socket.off('call:missed', onMissed); socket.off('call:ended', onEnded);
      socket.off('call:busy', onBusy); socket.off('connect', onConnect); socket.off('caption:recv', onCaption);
    };
  }, [socket, cleanup, setPeer, toast, addCaption, speak]);

  // Release camera and connections if the provider unmounts (sign-out, tab close handled by the browser).
  useEffect(() => () => { transportRef.current?.closeAll(); streamRef.current?.getTracks().forEach((t) => t.stop()); }, []);
  useEffect(() => {
    const onUnload = () => { if (callIdRef.current) socket?.emit('call:leave', { callId: callIdRef.current }); };
    window.addEventListener('pagehide', onUnload);
    return () => window.removeEventListener('pagehide', onUnload);
  }, [socket]);

  // ---- actions ----
  const startCall = useCallback(async (friends, callType = 'one-to-one') => {
    if (!isFree(phaseRef.current)) return false;
    setPhase('preparing'); setError(''); setEndReason(''); setPeers({});
    try {
      const [{ iceServers, maxParticipants: max }] = await Promise.all([callApi.ice(), acquireMedia()]);
      setMaxParticipants(max);
      const res = await emitAsync(socket, 'call:invite', { calleeIds: friends.map((f) => f.id), callType });
      callIdRef.current = res.callId;
      buildTransport(iceServers);
      setCallInfo({ callId: res.callId, callType: res.callType });
      setPeers(Object.fromEntries(res.invited.map((u) => [u.id, { user: u, state: 'ringing' }])));
      if (res.unavailable?.length) toast.toast(`${res.unavailable.length} ${res.unavailable.length === 1 ? 'person was' : 'people were'} not available to join.`);
      setPhase('ringing');
      return true;
    } catch (err) {
      cleanup('error', err.name ? mediaErrorMessage(err) : err.message);
      return false;
    }
  }, [socket, acquireMedia, buildTransport, cleanup, toast]);

  const acceptIncoming = useCallback(async () => {
    const inc = incoming;
    if (!inc || !isFree(phaseRef.current)) return false;
    setIncoming(null); setPhase('preparing'); setError(''); setEndReason(''); setPeers({});
    try {
      const [{ iceServers, maxParticipants: max }] = await Promise.all([callApi.ice(), acquireMedia()]);
      setMaxParticipants(max);
      callIdRef.current = inc.callId;
      const transport = buildTransport(iceServers);
      const res = await emitAsync(socket, 'call:accept', { callId: inc.callId });
      setCallInfo({ callId: inc.callId, callType: res.callType });
      setPeers(Object.fromEntries(res.participants.map((u) => [u.id, { user: u, state: 'connecting' }])));
      res.participants.forEach((u) => transport.connectTo(u.id)); // the newcomer always sends the offers
      setPhase('connecting');
      return true;
    } catch (err) {
      cleanup('error', err.code === 'CALL_GONE' ? 'This call has already ended.' : err.name ? mediaErrorMessage(err) : err.message);
      return false;
    }
  }, [incoming, socket, acquireMedia, buildTransport, cleanup]);

  const rejectIncoming = useCallback(() => {
    if (!incoming) return;
    socket?.emit('call:reject', { callId: incoming.callId });
    setIncoming(null);
  }, [incoming, socket]);

  const hangUp = useCallback(() => {
    if (callIdRef.current) socket?.emit('call:end', { callId: callIdRef.current });
    cleanup('ended');
    resetCall(); // we ended it ourselves, so there is no ended screen to show
  }, [socket, cleanup, resetCall]);

  const inviteMore = useCallback(async (users) => {
    const res = await emitAsync(socket, 'group:call:invite', { callId: callIdRef.current, userIds: users.map((u) => u.id) });
    setPeers((p) => ({ ...p, ...Object.fromEntries(res.invited.map((u) => [u.id, { user: u, state: 'ringing' }])) }));
    if (res.unavailable?.length) toast.toast('Some friends are offline, busy, or the call is full.');
  }, [socket, toast]);

  const toggleMic = useCallback(() => {
    const track = streamRef.current?.getAudioTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setMicOn(track.enabled);
  }, []);
  const toggleCam = useCallback(() => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setCamOn(track.enabled);
  }, []);

  const swapTrack = useCallback(async (kind, constraints) => {
    const fresh = await navigator.mediaDevices.getUserMedia(constraints);
    const track = fresh.getTracks()[0];
    if (kind === 'video') track.contentHint = 'motion';
    const stream = streamRef.current;
    const old = kind === 'video' ? stream.getVideoTracks()[0] : stream.getAudioTracks()[0];
    track.enabled = old ? old.enabled : true;
    if (old) { stream.removeTrack(old); old.stop(); }
    stream.addTrack(track);
    await transportRef.current?.replaceTrack(kind, track);
    setLocalStream(new MediaStream(stream.getTracks())); // new object so React re-renders the preview
    streamRef.current = stream;
    refreshDevices();
  }, [refreshDevices]);

  const selectCamera = useCallback(async (deviceId) => {
    selectedRef.current.video = deviceId;
    try { await swapTrack('video', { video: videoConstraints({ quality, deviceId, facing }) }); } catch (e) { toast.error(mediaErrorMessage(e)); }
  }, [swapTrack, quality, facing, toast]);
  const selectMic = useCallback(async (deviceId) => {
    selectedRef.current.audio = deviceId;
    try { await swapTrack('audio', { audio: { deviceId: { exact: deviceId }, echoCancellation: true, noiseSuppression: true } }); } catch (e) { toast.error(mediaErrorMessage(e)); }
  }, [swapTrack, toast]);
  const flipCamera = useCallback(async () => {
    const next = facing === 'user' ? 'environment' : 'user';
    selectedRef.current.video = '';
    try { await swapTrack('video', { video: videoConstraints({ quality, deviceId: '', facing: next }) }); setFacing(next); }
    catch (e) { toast.error(mediaErrorMessage(e)); }
  }, [facing, quality, swapTrack, toast]);
  const setQuality = useCallback(async (q) => {
    setQualityState(q);
    const track = streamRef.current?.getVideoTracks()[0];
    const p = QUALITY_PRESETS[q];
    try { await track?.applyConstraints({ width: { ideal: p.width }, height: { ideal: p.height }, frameRate: { ideal: p.frameRate } }); }
    catch (e) { toast.error(mediaErrorMessage(e)); }
  }, [toast]);

  // Optional AI hook: only runs if a real provider was registered by the integration team.
  resultRef.current = (r) => {
    if (r.status === 'processing') { setAiStatus('loading'); setAiError(''); }
    else if (r.status === 'idle') setAiStatus('ready');
    else if (r.status === 'error') { setAiStatus('error'); setAiError(r.text || 'Sign recognition could not start.'); }
    else if (r.status === 'result' && r.text) {
      setAiStatus('ready');
      draftRef.current = [...draftRef.current, r.text];
      setDraft(draftRef.current);
      clearTimeout(draftTimer.current);
      if (draftRef.current.length >= MAX_DRAFT_WORDS) flushRef.current();
      else draftTimer.current = setTimeout(() => flushRef.current(), SENTENCE_PAUSE_MS);
    }
  };
  useEffect(() => {
    if (phase !== 'connected' || !localStream || !callInfo) return;
    getRecognitionProvider().start?.({ stream: localStream, sessionId: callInfo.callId, participantId: me.id, onResult: (r) => resultRef.current?.(r) });
  }, [phase, callInfo, me?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const value = useMemo(() => ({
    phase, callInfo, peers, incoming, localStream, micOn, camOn, error, endReason, devices, quality, facing, maxParticipants,
    captions, draft, aiStatus, aiError, speakOn, toggleSpeak, sendDraftNow: flushDraft,
    startCall, acceptIncoming, rejectIncoming, hangUp, inviteMore, toggleMic, toggleCam, selectCamera, selectMic, flipCamera, setQuality, resetCall,
  }), [phase, callInfo, peers, incoming, localStream, micOn, camOn, error, endReason, devices, quality, facing, maxParticipants,
    captions, draft, aiStatus, aiError, speakOn, toggleSpeak, flushDraft,
    startCall, acceptIncoming, rejectIncoming, hangUp, inviteMore, toggleMic, toggleCam, selectCamera, selectMic, flipCamera, setQuality, resetCall]);

  return <CallContext.Provider value={value}>{children}</CallContext.Provider>;
}