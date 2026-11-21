import type { ReactNode } from 'react';
import { BookOpenText, CircleAlert } from 'lucide-react';
import { Link } from 'react-router';

export function Brand() {
  return (
    <Link className="ml-brand" to="/" aria-label="MindLink 首页">
      <span className="ml-brand-icon"><BookOpenText size={20} /></span>
      <span>MindLink</span>
    </Link>
  );
}

export function PageHead({ title, children }: { title: string; children?: ReactNode }) {
  return <header className="ml-page-head"><h1>{title}</h1>{children && <p>{children}</p>}</header>;
}

export function Issue({ message, retry }: { message: string; retry?: () => void }) {
  return (
    <div className="ml-error" role="alert">
      <CircleAlert size={18} aria-hidden="true" />
      <span>{message}</span>
      {retry && <button type="button" className="ml-text-button" onClick={retry}>重试</button>}
    </div>
  );
}

export function Loading() {
  return <p className="ml-loading" role="status">正在加载…</p>;
}
