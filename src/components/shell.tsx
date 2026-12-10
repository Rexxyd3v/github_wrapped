'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Menu, X, ArrowUpRight } from 'lucide-react';
import { Brand } from './ui';
import { useSession } from './session';

const pages = [
  { href: '/', label: 'Home' },
  { href: '/generate', label: 'Create' },
  { href: '/explore', label: 'Explore' },
  { href: '/about', label: 'About' },
];

export function Header() {
  const { user } = useSession();
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  return (
    <header className="header">
      <Brand />
      <button
        className="menu-toggle"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls="main-navigation"
        aria-label={open ? 'Close navigation' : 'Open navigation'}
      >
        {open ? <X /> : <Menu />}
      </button>
      <nav id="main-navigation" aria-label="Main navigation" className={open ? 'nav open' : 'nav'}>
        {pages.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            aria-current={pathname === href ? 'page' : undefined}
            onClick={() => setOpen(false)}
          >
            {label}
          </Link>
        ))}
        <Link
          className="button secondary nav-account"
          href={user ? '/dashboard' : '/signin'}
          aria-current={pathname === (user ? '/dashboard' : '/signin') ? 'page' : undefined}
          onClick={() => setOpen(false)}
        >
          {user ? 'My archive' : 'Sign in'}
          {user && <ArrowUpRight size={15} />}
        </Link>
      </nav>
    </header>
  );
}
export function Footer() {
  return (
    <footer className="footer">
      <Brand />
      <small>Independent project · Not affiliated with GitHub</small>
      <nav aria-label="Legal navigation">
        <Link href="/privacy">Privacy</Link>
        <span>·</span>
        <Link href="/terms">Terms</Link>
        <span>·</span>
        <Link href="/about">About</Link>
      </nav>
      <span className="footer-year">Made for your next chapter.</span>
    </footer>
  );
}
