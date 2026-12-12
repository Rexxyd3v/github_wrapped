'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Menu, X, ArrowUpRight, LogOut } from 'lucide-react';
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
  const [signingOut, setSigningOut] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const pathname = usePathname();
  async function logout() {
    if (signingOut) return;
    setSigningOut(true);
    setLogoutError('');
    try {
      const response = await fetch('/api/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!response.ok) throw new Error('Could not log out. Please try again.');
      try {
        Object.keys(sessionStorage)
          .filter((key) => key.startsWith('wrapped:'))
          .forEach((key) => sessionStorage.removeItem(key));
      } catch {
        // Session storage can be unavailable in restricted browsers.
      }
      window.location.replace('/');
    } catch (error) {
      setLogoutError(error instanceof Error ? error.message : 'Could not log out.');
      setSigningOut(false);
    }
  }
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
        {user && (
          <button
            type="button"
            className="button secondary nav-logout"
            onClick={logout}
            disabled={signingOut}
            aria-busy={signingOut}
          >
            <LogOut size={15} aria-hidden="true" />
            {signingOut ? 'Logging out…' : 'Log out'}
          </button>
        )}
        {logoutError && (
          <p className="nav-logout-error" role="alert">
            {logoutError}
          </p>
        )}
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
