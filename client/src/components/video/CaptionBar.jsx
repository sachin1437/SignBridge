import { Hand, Send, Volume2, VolumeX } from 'lucide-react';
import { useVoicePrefs } from '../../ai/speech.js';

const STATUS = {
  off: { dot: 'bg-paper/40', text: 'Recognition off' },
  loading: { dot: 'bg-paper/70 animate-pulse', text: 'Loading sign recognition…' },
  ready: { dot: 'bg-sage', text: 'Recognition on' },
  error: { dot: 'bg-danger', text: 'Recognition error' },
};

function Bubble({ entry, newest }) {
  return (
    <div className={`flex ${entry.mine ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-[85%] rounded-2xl px-4 py-2 ${entry.mine ? 'bg-terracotta text-forest' : 'bg-forest-700 text-paper'} ${newest ? '' : 'opacity-70'}`}>
        <p className="text-xs font-medium opacity-80">{entry.name}</p>
        <p className={newest ? 'text-xl font-bold sm:text-2xl' : 'text-base'}>{entry.text}</p>
      </div>
    </div>
  );
}

/** Live captions from the sign recogniser. Text only, so it never covers anyone's hands. */
export function CaptionBar({ captions, draft, aiStatus, aiError, speakOn, onToggleSpeak, onSendNow }) {
  const status = STATUS[aiStatus] ?? STATUS.off;
  const voice = useVoicePrefs();
  const shown = captions.slice(-3);
  const genderBtn = (g, label) => (
    <button type="button" onClick={() => voice.setGender(g)} aria-pressed={voice.gender === g}
      className={`min-h-[36px] rounded-lg px-3 text-sm font-medium ${voice.gender === g ? 'bg-paper text-forest' : 'bg-forest-700 text-paper hover:bg-forest-600'}`}>
      {label}
    </button>
  );

  return (
    <section aria-label="Live captions" className="border-t border-sage/20 bg-forest-800 px-3 py-3 text-paper sm:px-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold"><Hand size={16} aria-hidden="true" /> Live captions</h2>
          <span role="status" className="inline-flex items-center gap-2 rounded-full bg-forest-700 px-2.5 py-1 text-xs text-sage">
            <span className={`h-2 w-2 rounded-full ${status.dot}`} aria-hidden="true" />
            {status.text}
          </span>
        </div>
        <button type="button" onClick={onToggleSpeak} aria-pressed={speakOn}
          className="inline-flex min-h-[36px] items-center gap-2 rounded-lg bg-forest-700 px-3 text-sm font-medium hover:bg-forest-600">
          {speakOn ? <Volume2 size={16} aria-hidden="true" /> : <VolumeX size={16} aria-hidden="true" />}
          {speakOn ? 'Speaking on' : 'Speaking off'}
        </button>
      </div>

      {aiStatus === 'error' && <p className="mt-2 text-sm text-terracotta">{aiError}</p>}

      <div className="mt-3 flex min-h-[7.5rem] flex-col justify-end gap-2" aria-live="polite">
        {shown.length ? (
          shown.map((c, i) => <Bubble key={c.id} entry={c} newest={i === shown.length - 1} />)
        ) : (
          <p className="text-center text-sm text-sage">Sign to your camera. Pause for a moment and your sentence appears here and is spoken on the other device.</p>
        )}
      </div>

      <div className="mt-3 flex min-h-[40px] flex-wrap items-center gap-2">
        {draft.length > 0 && (
          <>
            <span className="text-xs text-sage">Signing:</span>
            {draft.map((w, i) => <span key={`${w}-${i}`} className="rounded-full bg-forest-700 px-3 py-1 text-sm">{w}</span>)}
            <button type="button" onClick={onSendNow}
              className="ml-auto inline-flex min-h-[36px] items-center gap-2 rounded-lg bg-terracotta px-3 text-sm font-medium text-forest hover:bg-terracotta-dark hover:text-paper">
              <Send size={16} aria-hidden="true" /> Send now
            </button>
          </>
        )}
      </div>

      {voice.supported && (
        <details className="mt-1 text-sm">
          <summary className="cursor-pointer text-sage">Voice settings</summary>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {genderBtn('female', 'Female')}
            {genderBtn('male', 'Male')}
            <select aria-label="Voice" value={voice.voiceURI} onChange={(e) => voice.setVoice(e.target.value)}
              className="min-h-[36px] max-w-full rounded-lg bg-forest-700 px-2 text-sm text-paper">
              {voice.voices.map((v) => <option key={v.voiceURI} value={v.voiceURI}>{v.name}</option>)}
            </select>
            <button type="button" onClick={voice.test} className="min-h-[36px] rounded-lg bg-forest-700 px-3 text-sm font-medium hover:bg-forest-600">Test voice</button>
          </div>
        </details>
      )}
    </section>
  );
}