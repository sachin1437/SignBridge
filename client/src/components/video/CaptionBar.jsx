import { Hand, Volume2, VolumeX } from 'lucide-react';

const STATUS_TEXT = {
  loading: 'Loading sign recognition…',
  ready: 'Sign recognition is on. Sign to your camera and the text appears here.',
};

/** Live captions from the sign recogniser. Text only, so it never covers anyone's hands. */
export function CaptionBar({ captions, aiStatus, aiError, speakOn, onToggleSpeak }) {
  const latest = captions[captions.length - 1];
  const earlier = captions.slice(0, -1);
  return (
    <div className="border-t border-sage/30 bg-forest-800 px-4 py-3 text-paper">
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-sm text-sage" role="status">
          <Hand size={16} aria-hidden="true" />
          {aiStatus === 'error' ? <span className="text-terracotta">{aiError}</span> : (STATUS_TEXT[aiStatus] ?? 'Sign recognition is off.')}
        </p>
        <button type="button" onClick={onToggleSpeak} aria-pressed={speakOn}
          className="inline-flex min-h-[36px] items-center gap-2 rounded-lg bg-forest-700 px-3 text-sm font-medium hover:bg-forest-600">
          {speakOn ? <Volume2 size={16} aria-hidden="true" /> : <VolumeX size={16} aria-hidden="true" />}
          {speakOn ? 'Speaking on' : 'Speaking off'}
        </button>
      </div>
      <div className="mt-2 min-h-[3.5rem]" aria-live="polite">
        {latest ? (
          <>
            {earlier.map((c) => (
              <p key={c.id} className="truncate text-sm text-sage">{c.name}: {c.text}</p>
            ))}
            <p className="text-2xl font-bold">{latest.name}: {latest.text}</p>
          </>
        ) : (
          <p className="text-sm text-sage">No signs recognised yet.</p>
        )}
      </div>
    </div>
  );
}