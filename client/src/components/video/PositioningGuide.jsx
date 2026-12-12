import { useState } from 'react';
import { HelpCircle, X } from 'lucide-react';

/** Dashed outline drawn over the local preview: head, shoulders and two hand zones. */
export function FramingGuide() {
  return (
    <svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid meet" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
      <g fill="none" stroke="#F8F5ED" strokeOpacity="0.85" strokeWidth="0.6" strokeDasharray="2 2">
        <ellipse cx="80" cy="26" rx="9" ry="11" />
        <path d="M52 62 C54 44 66 40 80 40 C94 40 106 44 108 62" />
        <rect x="14" y="40" width="34" height="38" rx="4" stroke="#C47B55" strokeOpacity="1" />
        <rect x="112" y="40" width="34" height="38" rx="4" stroke="#C47B55" strokeOpacity="1" />
      </g>
    </svg>
  );
}

export function PositioningGuide({ open: controlled, onClose }) {
  const [openState, setOpenState] = useState(false);
  const open = controlled ?? openState;
  const close = onClose ?? (() => setOpenState(false));
  return (
    <>
      {controlled === undefined && (
        <button type="button" className="btn-ghost btn-sm" onClick={() => setOpenState(true)}><HelpCircle size={16} aria-hidden="true" /> Camera positioning guide</button>
      )}
      {open && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-forest/60 p-4" onMouseDown={(e) => e.target === e.currentTarget && close()}>
          <div role="dialog" aria-modal="true" aria-labelledby="guide-title" className="panel max-h-[90vh] w-full max-w-lg overflow-y-auto p-6">
            <div className="flex items-start justify-between gap-4">
              <h2 id="guide-title" className="text-xl font-bold">Frame yourself so signs are easy to read</h2>
              <button type="button" onClick={close} aria-label="Close guide" className="-m-2 flex h-10 w-10 items-center justify-center rounded hover:bg-ivory"><X size={20} /></button>
            </div>
            <div className="relative mt-4 aspect-video overflow-hidden rounded-lg bg-forest"><FramingGuide /></div>
            <ul className="mt-5 space-y-2.5 text-[15px] leading-relaxed">
              <li>Sit or stand about an arm and a half from the camera so your head, shoulders and both hands fit in the frame.</li>
              <li>Keep your hands inside the terracotta boxes while signing, including when they move wide.</li>
              <li>Put light in front of you (a window or lamp facing you). Avoid a bright window behind you.</li>
              <li>Wear a plain colour that contrasts with your skin, and use a plain background if you can.</li>
              <li>Prop the device so it stays still. On a phone, turn it sideways (landscape).</li>
              <li>Choose “Sign clarity” in camera settings for the sharpest, smoothest picture your connection allows.</li>
            </ul>
            <div className="mt-6 flex justify-end"><button type="button" className="btn-primary" onClick={close}>Got it</button></div>
          </div>
        </div>
      )}
    </>
  );
}
