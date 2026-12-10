import { MarkGithubIcon } from '@primer/octicons-react';
import Link from 'next/link';
import type { ReactNode, ButtonHTMLAttributes } from 'react';
import { ArrowUpRight } from 'lucide-react';

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="brand" aria-label="Git Wrapped home">
      <MarkGithubIcon size={23} className="github-logo" aria-hidden="true" />
      <span>{compact ? 'Wrapped' : 'Git Wrapped'}</span>
    </Link>
  );
}
export function Badge({ children, accent = false }: { children: ReactNode; accent?: boolean }) {
  return <span className={`badge ${accent ? 'accent' : ''}`}>{children}</span>;
}
export function Button({
  children,
  secondary,
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { secondary?: boolean }) {
  return (
    <button className={`button ${secondary ? 'secondary' : ''} ${className}`} {...props}>
      {children}
    </button>
  );
}
export function ButtonLink({
  children,
  href,
  secondary,
  arrow = false,
  className = '',
}: {
  children: ReactNode;
  href: string;
  secondary?: boolean;
  arrow?: boolean;
  className?: string;
}) {
  return (
    <Link className={`button ${secondary ? 'secondary' : ''} ${className}`} href={href}>
      {children}
      {arrow && <ArrowUpRight size={17} aria-hidden="true" />}
    </Link>
  );
}
export function MetricCard({
  label,
  value,
  note,
}: {
  label: string;
  value: string;
  note?: string;
}) {
  return (
    <div className="card metric">
      <p>{label}</p>
      <strong className={value.length > 10 ? 'small-value' : ''}>{value}</strong>
      <small>{note}</small>
    </div>
  );
}
export function Notice({ children, error = false }: { children: ReactNode; error?: boolean }) {
  return (
    <div className={`notice ${error ? 'notice-error' : ''}`} role={error ? 'alert' : 'status'}>
      {children}
    </div>
  );
}
