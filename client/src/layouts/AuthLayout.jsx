import { Link } from 'react-router-dom';
import { Logo } from '../components/common/Logo.jsx';

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="px-6 py-5 sm:px-10"><Logo /></header>
      <main className="flex flex-1 items-start justify-center px-4 pb-16 pt-6 sm:items-center">
        <div className="w-full max-w-md">
          <h1 className="text-3xl font-extrabold leading-tight">{title}</h1>
          {subtitle && <p className="mt-2 text-[15px] leading-relaxed text-muted">{subtitle}</p>}
          <div className="panel mt-7 p-6 sm:p-7">{children}</div>
          {footer && <p className="mt-5 text-center text-[15px] text-muted">{footer}</p>}
        </div>
      </main>
      <footer className="px-6 py-5 text-center text-sm text-muted">Communication Beyond Words. <Link to="/" className="underline">Back to home</Link></footer>
    </div>
  );
}
