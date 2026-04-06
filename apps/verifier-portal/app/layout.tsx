import type { ReactNode } from 'react';

import { Navbar } from '../components/Navbar';

import './globals.css';

export const metadata = {
  title: 'DID Vault Verifier Portal',
  description: 'Cryptographic verification for decentralized identity credentials'
};

const themeInitScript = `
(function() {
  try {
    const saved = localStorage.getItem('did-vault-theme');
    if (saved === 'dark') {
      document.documentElement.classList.add('dark');
    }
  } catch (e) {
    // Ignore localStorage read failures in constrained environments.
  }
})();
`;

export default function RootLayout({ children }: { children: ReactNode }): JSX.Element {
  return (
    <html lang="en">
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <Navbar />
        <main className="app-shell">{children}</main>
      </body>
    </html>
  );
}
