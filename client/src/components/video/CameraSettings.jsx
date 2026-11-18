import { QUALITY_PRESETS } from '../../constants/index.js';
import { X } from 'lucide-react';

/** In-call panel: device pickers, quality, framing options. All state comes from CallContext. */
export function CameraSettings({ devices, quality, onQuality, onCamera, onMic, currentCameraId, currentMicId, mirror, onMirror, fit, onFit, guide, onGuide, onOpenGuide, onClose }) {
  return (
    <section aria-labelledby="cam-settings-title" className="panel w-full max-w-sm p-5">
      <div className="flex items-center justify-between">
        <h2 id="cam-settings-title" className="text-lg font-bold">Camera and sound</h2>
        <button type="button" onClick={onClose} aria-label="Close camera settings" className="-m-2 flex h-10 w-10 items-center justify-center rounded hover:bg-ivory"><X size={18} /></button>
      </div>
      <div className="mt-4 space-y-4">
        {devices.video.length > 0 && (
          <div>
            <label htmlFor="cam-select" className="label">Camera</label>
            <select id="cam-select" className="input" value={currentCameraId || ''} onChange={(e) => onCamera(e.target.value)}>
              {devices.video.map((d, i) => <option key={d.deviceId} value={d.deviceId}>{d.label || `Camera ${i + 1}`}</option>)}
            </select>
          </div>
        )}
        {devices.audio.length > 0 && (
          <div>
            <label htmlFor="mic-select" className="label">Microphone</label>
            <select id="mic-select" className="input" value={currentMicId || ''} onChange={(e) => onMic(e.target.value)}>
              {devices.audio.map((d, i) => <option key={d.deviceId} value={d.deviceId}>{d.label || `Microphone ${i + 1}`}</option>)}
            </select>
          </div>
        )}
        <div>
          <label htmlFor="quality-select" className="label">Video quality</label>
          <select id="quality-select" className="input" value={quality} onChange={(e) => onQuality(e.target.value)}>
            {Object.entries(QUALITY_PRESETS).map(([key, p]) => <option key={key} value={key}>{p.label}</option>)}
          </select>
          <p className="mt-1.5 text-sm text-muted">Higher frame rates make fast hand movements easier to follow.</p>
        </div>
        <fieldset className="space-y-2.5">
          <legend className="label">Your picture</legend>
          <label className="flex min-h-[40px] items-center gap-3 text-[15px]"><input type="checkbox" className="h-5 w-5 accent-forest" checked={guide} onChange={(e) => onGuide(e.target.checked)} /> Show framing guide on my preview</label>
          <label className="flex min-h-[40px] items-center gap-3 text-[15px]"><input type="checkbox" className="h-5 w-5 accent-forest" checked={mirror} onChange={(e) => onMirror(e.target.checked)} /> Mirror my preview</label>
          <label className="flex min-h-[40px] items-center gap-3 text-[15px]"><input type="checkbox" className="h-5 w-5 accent-forest" checked={fit === 'cover'} onChange={(e) => onFit(e.target.checked ? 'cover' : 'contain')} /> Fill the tile (may crop edges)</label>
        </fieldset>
        <button type="button" className="btn-ghost w-full" onClick={onOpenGuide}>Camera positioning guide</button>
      </div>
    </section>
  );
}
