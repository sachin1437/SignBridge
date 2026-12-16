import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useCall } from '../../context/CallContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { friendApi } from '../../services/api.js';
import { VideoCall } from '../../components/video/VideoCall.jsx';
import { GroupVideoGrid } from '../../components/video/GroupVideoGrid.jsx';
import { VideoTile } from '../../components/video/VideoTile.jsx';
import { VideoCallControls } from '../../components/video/VideoCallControls.jsx';
import { CaptionBar } from '../../components/video/CaptionBar.jsx';
import { CameraSettings } from '../../components/video/CameraSettings.jsx';
import { ParticipantList } from '../../components/video/ParticipantList.jsx';
import { OutgoingCallScreen } from '../../components/video/OutgoingCallScreen.jsx';
import { PositioningGuide } from '../../components/video/PositioningGuide.jsx';
import { LoadingState } from '../../components/common/States.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { withPresence } from '../../store/index.js';

const END_TEXT = {
  ended: 'The call has ended.', rejected: 'They declined the call.', missed: 'No one answered.', cancelled: 'The call was cancelled.',
  'connection-lost': 'The call ended because your connection dropped.', error: 'The call could not start.',
};

/** Shared shell for the one-to-one and group call pages. */
export default function CallRoom() {
  const call = useCall();
  const me = useSelector((s) => s.auth.user);
  const presence = useSelector((s) => s.realtime.presence);
  const toast = useToast();
  const navigate = useNavigate();
  const [panel, setPanel] = useState(null); // 'camera' | 'people' | null
  const [guideOpen, setGuideOpen] = useState(false);
  const [mirror, setMirror] = useState(true);
  const [fit, setFit] = useState('contain');
  const [guide, setGuide] = useState(false);
  const [friends, setFriends] = useState([]);
  const isGroup = call.callInfo?.callType === 'group';
  useDocumentTitle(isGroup ? 'Group call' : 'Video call');

  const { phase, resetCall } = call;
  useEffect(() => () => { if (phase === 'ended') resetCall(); }, [phase, resetCall]);

  const peerList = Object.entries(call.peers);
  const visiblePeers = peerList.filter(([, p]) => !['declined', 'missed'].includes(p.state));
  const friendsToInvite = useMemo(() => friends.map((f) => withPresence(f, presence)).filter((f) => f.online && !call.peers[f.id]), [friends, presence, call.peers]);

  if (call.phase === 'idle') return <Navigate to="/app/calls" replace />;
  if (call.phase === 'preparing') return <LoadingState label="Starting your camera and connecting…" className="min-h-[50vh]" />;
  if (call.phase === 'ended') {
    return (
      <div className="mx-auto max-w-md py-16 text-center" role="status">
        <h1 className="text-2xl font-bold">{END_TEXT[call.endReason] ?? END_TEXT.ended}</h1>
        {call.error && <p className="mt-3 text-muted">{call.error}</p>}
        <div className="mt-7 flex justify-center gap-3">
          <Link to="/app/calls" className="btn-primary" onClick={call.resetCall}>Back to calls</Link>
          <PositioningGuide />
        </div>
      </div>
    );
  }

  const localTile = { stream: call.localStream, user: me, label: 'You', muted: true, mirror, fit, camOff: !call.camOn, micOff: !call.micOn, showGuide: guide };
  const peerTile = ([id, p]) => ({ key: id, props: { stream: p.stream, user: p.user, label: p.user?.name ?? 'Participant', state: p.state === 'connected' ? undefined : p.state, fit: 'contain' } });
  const ringingAlone = call.phase === 'ringing' && !isGroup;
  const openInvite = async () => {
    if (!friends.length) friendApi.list().then((r) => setFriends(r.friends)).catch(() => {});
    setPanel(panel === 'people' ? null : 'people');
  };
  const end = () => { call.hangUp(); navigate('/app/calls'); };
  const statusText = { ringing: 'Ringing…', connecting: 'Connecting…', connected: isGroup ? `${visiblePeers.length + 1} in the call` : 'Connected' }[call.phase];

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">{isGroup ? 'Group video call' : 'Video call'}</h1>
        <p role="status" className="rounded-full border border-line bg-paper px-3 py-1 text-sm">{statusText}</p>
      </div>
      <div className="relative overflow-hidden rounded-lg bg-forest-800">
        <div className="flex min-h-[55vh] flex-col p-2 sm:p-3">
          {ringingAlone ? (
            <>
              <OutgoingCallScreen peers={call.peers} onCancel={end} />
              <VideoTile {...localTile} className="mx-auto aspect-video w-full max-w-sm" />
            </>
          ) : isGroup ? (
            <GroupVideoGrid tiles={[{ key: 'local', props: localTile }, ...visiblePeers.map(peerTile)]} />
          ) : (
            <VideoCall remote={visiblePeers[0] ? peerTile(visiblePeers[0]).props : { user: peerList[0]?.[1].user, label: 'Waiting…', state: 'connecting' }} local={localTile} />
          )}
        </div>
        {call.phase === 'connected' && (
          <CaptionBar captions={call.captions} draft={call.draft} aiStatus={call.aiStatus} aiError={call.aiError} speakOn={call.speakOn} onToggleSpeak={call.toggleSpeak} onSendNow={call.sendDraftNow} />
        )}
        <VideoCallControls
          micOn={call.micOn} camOn={call.camOn} onMic={call.toggleMic} onCam={call.toggleCam} onFlip={call.flipCamera}
          canFlip={call.devices.video.length > 1 && /Android|iPhone|iPad/i.test(navigator.userAgent)}
          onSettings={() => setPanel(panel === 'camera' ? null : 'camera')} onParticipants={openInvite} isGroup={isGroup} onEnd={end}
          endLabel={isGroup ? 'Leave' : 'End call'}
        />
      </div>
      {panel === 'camera' && (
        <CameraSettings
          devices={call.devices} quality={call.quality} onQuality={call.setQuality} onCamera={call.selectCamera} onMic={call.selectMic}
          currentCameraId={call.localStream?.getVideoTracks()[0]?.getSettings().deviceId} currentMicId={call.localStream?.getAudioTracks()[0]?.getSettings().deviceId}
          mirror={mirror} onMirror={setMirror} fit={fit} onFit={setFit} guide={guide} onGuide={setGuide} onOpenGuide={() => setGuideOpen(true)} onClose={() => setPanel(null)}
        />
      )}
      {panel === 'people' && (
        <ParticipantList me={me} peers={call.peers} friendsToInvite={friendsToInvite} canInvite={isGroup} max={call.maxParticipants}
          onInvite={(f) => call.inviteMore([f]).catch((e) => toast.error(e.message))} onClose={() => setPanel(null)} />
      )}
      <PositioningGuide open={guideOpen} onClose={() => setGuideOpen(false)} />
    </div>
  );
}