'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { useState } from 'react';

import { ThemeToggle } from './ThemeToggle';

const links = [
  { href: '/', label: 'Home' },
  { href: '/verify', label: 'Verify' },
  { href: '/audit', label: 'Audit Trail' },
  { href: '/how-it-works', label: 'How It Works' }
];

export function Navbar(): JSX.Element {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link className="brand" href="/">
          <span className="brand-mark">◈</span> DID VAULT
        </Link>

        <nav className="nav-links desktop-nav" aria-label="Primary navigation">
          {links.map((link) => (
            <Link
              key={link.href}
              className={`nav-link ${pathname === link.href ? 'active' : ''}`}
              href={link.href}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="nav-actions">
          <ThemeToggle />
          <button type="button" className="btn btn-ghost connect-btn">
            Connect Wallet
          </button>
          <button
            type="button"
            className="btn btn-ghost mobile-menu-btn"
            aria-label="Toggle navigation menu"
            onClick={() => setMenuOpen((value) => !value)}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {menuOpen ? (
        <div className="mobile-overlay" role="dialog" aria-modal="true">
          <nav className="mobile-nav" aria-label="Mobile navigation">
            {links.map((link) => (
              <Link
                key={link.href}
                className={`mobile-link ${pathname === link.href ? 'active' : ''}`}
                href={link.href}
                onClick={() => setMenuOpen(false)}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      ) : null}
    </header>
  );
}
