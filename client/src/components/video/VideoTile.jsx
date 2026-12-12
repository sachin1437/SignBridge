import { useEffect, useRef } from 'react';
import { MicOff, VideoOff } from 'lucide-react';
import { UserAvatar } from '../common/UserAvatar.jsx';
import { FramingGuide } from './PositioningGuide.jsx';

/**
 * One video surface. Defaults to object-contain so hands at the edge of the frame are never cropped.
 * Controls are never drawn over the picture (they live in a bar below), so they cannot hide hands.
 */
export function VideoTile({ stream, user, label, muted = false, mirror = false, fit = 'contain', camOff = false, micOff = false, state, showGuide = false, className = '' }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current && ref.current.srcObject !== stream) ref.current.srcObject = stream ?? null;
  }, [stream]);
  const hasVideo = stream?.getVideoTracks().some((t) => t.readyState === 'live') && !camOff;
  const statusText = { connecting: 'Connecting…', reconnecting: 'Reconnecting…', failed: 'Connection lost', ringing: 'Ringing…', declined: 'Declined', missed: 'No answer' }[state];

  return (
    <figure className={`relative overflow-hidden rounded-lg bg-forest ${className}`}>
      <video ref={ref} autoPlay playsInline muted={muted} aria-label={label}
        className={`h-full w-full ${fit === 'cover' ? 'object-cover' : 'object-contain'} ${mirror ? '-scale-x-100' : ''} ${hasVideo ? '' : 'invisible'}`} />
      {!hasVideo && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-paper">
          <UserAvatar user={user} size="lg" />
          <span className="flex items-center gap-2 text-sm"><VideoOff size={16} aria-hidden="true" /> {camOff ? 'Camera is off' : 'No video yet'}</span>
        </div>
      )}
      {showGuide && hasVideo && <FramingGuide />}
      <figcaption className="absolute bottom-2 left-2 flex max-w-[90%] items-center gap-2 rounded bg-forest/80 px-2.5 py-1 text-sm text-paper">
        <span className="truncate">{label}</span>
        {micOff && <span className="inline-flex items-center gap-1 text-terracotta"><MicOff size={14} aria-hidden="true" /><span className="sr-only">Microphone off</span></span>}
        {statusText && <span className="whitespace-nowrap text-sage" role="status">{statusText}</span>}
      </figcaption>
    </figure>
  );
}
