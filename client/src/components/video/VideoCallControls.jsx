import { Camera, Mic, MicOff, PhoneOff, Settings2, SwitchCamera, Users, Video, VideoOff } from 'lucide-react';

function Control({ onClick, label, active = true, danger = false, children, pressed }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} aria-pressed={pressed}
      className={`flex h-14 min-w-[56px] flex-col items-center justify-center gap-0.5 rounded-lg px-3 text-xs font-medium transition-colors sm:min-w-[72px] ${
        danger ? 'bg-danger text-paper hover:opacity-90' : active ? 'bg-forest-700 text-paper hover:bg-forest-600' : 'bg-paper text-forest hover:bg-ivory'}`}>
      {children}
      <span>{label}</span>
    </button>
  );
}

/** Lives in its own bar under the video so buttons never cover a signer's hands. */
export function VideoCallControls({ micOn, camOn, onMic, onCam, onFlip, onSettings, onParticipants, onEnd, canFlip, isGroup, endLabel = 'End call' }) {
  return (
    <div role="toolbar" aria-label="Call controls" className="flex flex-wrap items-center justify-center gap-2 bg-forest px-3 py-3 sm:gap-3">
      <Control onClick={onMic} pressed={!micOn} active={micOn} label={micOn ? 'Mute' : 'Unmute'}>{micOn ? <Mic size={20} aria-hidden="true" /> : <MicOff size={20} aria-hidden="true" />}</Control>
      <Control onClick={onCam} pressed={!camOn} active={camOn} label={camOn ? 'Stop video' : 'Start video'}>{camOn ? <Video size={20} aria-hidden="true" /> : <VideoOff size={20} aria-hidden="true" />}</Control>
      {canFlip && <Control onClick={onFlip} label="Flip camera"><SwitchCamera size={20} aria-hidden="true" /></Control>}
      <Control onClick={onSettings} label="Camera"><Settings2 size={20} aria-hidden="true" /></Control>
      {isGroup && <Control onClick={onParticipants} label="People"><Users size={20} aria-hidden="true" /></Control>}
      <Control onClick={onEnd} danger label={endLabel}><PhoneOff size={20} aria-hidden="true" /></Control>
    </div>
  );
}

export { Camera };
