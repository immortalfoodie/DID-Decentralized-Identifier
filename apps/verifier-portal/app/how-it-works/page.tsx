'use client';

import { useState } from 'react';

const faq = [
  {
    q: 'Is this legally equivalent to sharing Aadhaar photocopies?',
    a: 'The system is designed for cryptographic assurance of claims, while keeping raw documents private.'
  },
  {
    q: 'Does the verifier store my personal data?',
    a: 'Verifier flows are designed to store proof outcomes and on-chain audit records, not raw personal claims.'
  },
  {
    q: 'What happens if a credential is revoked?',
    a: 'Revocation is checked against the on-chain revocation registry during every verification.'
  }
];

export default function HowItWorksPage(): JSX.Element {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="page">
      <section className="section card" style={{ background: 'var(--bg-secondary)' }}>
        <h2>The Problem</h2>
        <div className="stats-grid" style={{ marginTop: 12 }}>
          <article className="stat-card" style={{ borderBottomColor: 'var(--accent-coral)' }}>
            <div className="stat-value">815M</div>
            <div className="stat-label">ICMR records exposed (2023)</div>
          </article>
          <article className="stat-card" style={{ borderBottomColor: 'var(--accent-coral)' }}>
            <div className="stat-value">500M+</div>
            <div className="stat-label">Aadhaar records in breach reports</div>
          </article>
          <article className="stat-card" style={{ borderBottomColor: 'var(--accent-coral)' }}>
            <div className="stat-value">0</div>
            <div className="stat-label">Ways to track photocopy misuse</div>
          </article>
        </div>
      </section>

      {[
        {
          no: '02',
          title: 'Issue Verifiable Credentials',
          body: 'Government issuer signs Aadhaar and PAN credentials with DID-based keys.'
        },
        {
          no: '03',
          title: 'Encrypt & Store On IPFS',
          body: 'Credential payloads are encrypted client-side and stored as content-addressed CIDs.'
        },
        {
          no: '04',
          title: 'Generate ZKP On Device',
          body: 'Circuits prove claims like age threshold without exposing raw data.'
        },
        {
          no: '05',
          title: 'Verifier Checks Proof',
          body: 'Verifier runs Groth16 checks plus signature and revocation verification.'
        },
        {
          no: '06',
          title: 'Record Audit Event',
          body: 'Verification metadata hash is logged on Sepolia for transparency and accountability.'
        }
      ].map((item, index) => (
        <section key={item.no} className="section card" style={{ position: 'relative' }}>
          <span className="step-number" style={{ top: 18, right: 18 }}>
            {item.no}
          </span>
          <h3>{item.title}</h3>
          <p style={{ marginTop: 8 }}>{item.body}</p>
          <pre className="card mono" style={{ marginTop: 12, background: 'var(--bg-secondary)' }}>
{`// circuit fragment ${item.no}
signal input privateValue;
signal input publicConstraint;
component check = LessEqThan(64);
check.in[0] <== privateValue;
check.in[1] <== publicConstraint;
check.out === 1;`}
          </pre>
          {index % 2 === 0 ? <div className="step-icon" style={{ marginTop: 10 }}>+</div> : null}
        </section>
      ))}

      <section className="section">
        <h2 className="section-title">FAQ</h2>
        {faq.map((item, index) => {
          const isOpen = openFaq === index;
          return (
            <article key={item.q} className="faq-item">
              <button
                type="button"
                className="faq-trigger"
                onClick={() => setOpenFaq((value) => (value === index ? null : index))}
              >
                <span>{item.q}</span>
                <span style={{ transform: isOpen ? 'rotate(90deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}>
                  ›
                </span>
              </button>
              {isOpen ? <div className="faq-content">{item.a}</div> : null}
            </article>
          );
        })}
      </section>
    </div>
  );
}
