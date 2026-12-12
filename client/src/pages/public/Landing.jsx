import { Link } from 'react-router-dom';
import { Logo } from '../../components/common/Logo.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';

/** The hero shows the product's own idea: a camera frame with room for both hands. */
function FrameDiagram() {
  return (
    <svg viewBox="0 0 480 320" role="img" aria-label="A video frame showing a person's head and shoulders, with two boxes marking where both hands stay visible" className="w-full">
      <rect x="4" y="4" width="472" height="312" rx="10" fill="#172D29" />
      <ellipse cx="240" cy="108" rx="34" ry="42" fill="none" stroke="#A8B8A0" strokeWidth="2" />
      <path d="M150 300 C152 210 190 176 240 176 C290 176 328 210 330 300" fill="none" stroke="#A8B8A0" strokeWidth="2" />
      <rect x="28" y="170" width="112" height="124" rx="10" fill="none" stroke="#C47B55" strokeWidth="2.5" strokeDasharray="7 6" />
      <rect x="340" y="170" width="112" height="124" rx="10" fill="none" stroke="#C47B55" strokeWidth="2.5" strokeDasharray="7 6" />
      <text x="84" y="236" textAnchor="middle" fontFamily="Inter, sans-serif" fontSize="15" fill="#F8F5ED">left hand</text>
      <text x="396" y="236" textAnchor="middle" fontFamily="Inter, sans-serif" fontSize="15" fill="#F8F5ED">right hand</text>
    </svg>
  );
}

const features = [
  ['Video calls built for signing', 'Large, uncropped video, controls placed below the picture so they never cover your hands, and a quality preset that favours smooth motion.'],
  ['Friends, not strangers', 'Find people by username, send a request, and only accepted friends can message or call you.'],
  ['Messages when video is not the moment', 'Real-time text chat with read receipts, for quick notes and plans.'],
  ['Group calls', 'Bring a small circle of friends into one call. Group size is limited on purpose so the picture stays clear.'],
];
const steps = [
  ['Create your account', 'Confirm your email with a 6-digit code and choose a username.'],
  ['Add friends', 'Search for a username and send a request. They accept when ready.'],
  ['Start a conversation', 'Message them, or press Video call when they are online.'],
];

export default function Landing() {
  useDocumentTitle('');
  return (
    <div className="min-h-screen">
      <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-paper focus:px-4 focus:py-2">Skip to content</a>
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <Logo />
        <nav aria-label="Account" className="flex items-center gap-2 sm:gap-3">
          <Link to="/login" className="btn-ghost">Log in</Link>
          <Link to="/register" className="btn-primary">Get started</Link>
        </nav>
      </header>

      <main id="content">
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-10 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:pt-16">
          <div>
            <h1 className="text-5xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">Communication Beyond Words.</h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-muted">
              Connect with people, communicate through gestures, and bring conversations closer. SignBridge is designed to make communication more inclusive through the power of Indian Sign Language.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link to="/register" className="btn-accent min-h-[52px] px-7 text-base">Create your account</Link>
              <Link to="/login" className="btn-ghost min-h-[52px] px-7 text-base">Log in</Link>
            </div>
            <p className="mt-5 text-sm text-muted">Every Gesture Has a Voice.</p>
          </div>
          <FrameDiagram />
        </section>

        <section className="border-y border-line bg-paper">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[1fr_1.4fr]">
            <div>
              <h2 className="text-3xl font-bold leading-tight">Made for people who talk with their hands.</h2>
              <p className="mt-4 max-w-sm leading-relaxed text-muted">
                Most video apps shrink you into a corner and crop the edges. SignBridge keeps the whole frame, where your signing lives, front and centre.
              </p>
            </div>
            <dl className="divide-y divide-line">
              {features.map(([title, text]) => (
                <div key={title} className="py-5 first:pt-0 last:pb-0">
                  <dt className="text-lg font-bold">{title}</dt>
                  <dd className="mt-1.5 max-w-xl leading-relaxed text-muted">{text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
          <h2 className="text-3xl font-bold">How it works</h2>
          <ol className="mt-8 grid gap-8 md:grid-cols-3">
            {steps.map(([title, text], i) => (
              <li key={title} className="border-t-2 border-forest pt-4">
                <p className="font-display text-sm font-bold text-terracotta-dark">Step {i + 1}</p>
                <h3 className="mt-1 text-lg font-bold">{title}</h3>
                <p className="mt-2 leading-relaxed text-muted">{text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="bg-forest text-paper">
          <div className="mx-auto grid max-w-6xl gap-8 px-5 py-16 sm:px-8 md:grid-cols-2">
            <h2 className="text-3xl font-bold leading-tight">Accessible from the first tap.</h2>
            <p className="leading-relaxed text-paper/85">
              Keyboard-friendly navigation, clear focus outlines, large buttons, captions-ready layouts, and status shown in words as well as colour. Sign language recognition is being built by a separate team and will plug into SignBridge when it is ready.
            </p>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-sm text-muted sm:px-8">
        <Logo />
        <p>Communication Beyond Words.</p>
        <nav aria-label="Footer" className="flex gap-5"><Link to="/login" className="underline">Log in</Link><Link to="/register" className="underline">Get started</Link></nav>
      </footer>
    </div>
  );
}
