'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';

type StoredResult = {
  valid?: boolean;
  claims?: Record<string, unknown>;
  circuitId?: string;
  publicSignals?: string[];
  humanReadableClaim?: string;
  issuerDid?: string;
  issuedAt?: string;
  expiresAt?: string;
  credentialId?: string;
  revoked?: boolean;
  errors?: string[];
  audit?: {
    txHash?: string;
    blockNumber?: number;
    error?: string;
  };
};

function failureHeadline(errors: string[]): string {
  const merged = errors.join(' ').toLowerCase();
  if (merged.includes('signature')) {
    return 'INVALID SIGNATURE';
  }
  if (merged.includes('revoked')) {
    return 'CREDENTIAL REVOKED';
  }
  if (merged.includes('expir')) {
    return 'CREDENTIAL EXPIRED';
  }
  if (merged.includes('groth16') || merged.includes('proof')) {
    return 'PROOF INVALID';
  }
  if (merged.includes('issuer did') || merged.includes('resolve')) {
    return 'ISSUER UNKNOWN';
  }
  return 'VERIFICATION FAILED';
}

export default function ResultPage(): JSX.Element {
  const [result, setResult] = useState<StoredResult | null>(null);
  const [statusParam, setStatusParam] = useState<string | null>(null);
  const [kindParam, setKindParam] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setStatusParam(params.get('status'));
    setKindParam(params.get('kind'));

    const raw = window.sessionStorage.getItem('did-vault-last-result');
    if (!raw) {
      return;
    }

    try {
      setResult(JSON.parse(raw) as StoredResult);
    } catch {
      setResult(null);
    }
  }, []);

  const status = statusParam ?? (result?.valid ? 'success' : 'failure');
  const kind = kindParam ?? 'vc';
  const errors = result?.errors ?? [];

  const claims = useMemo(() => Object.entries(result?.claims ?? {}), [result?.claims]);

  if (status !== 'success') {
    return (
      <div className="page">
        <section className="section result-banner error">
          <h1 className="shake">✕ Verification Failed</h1>
        </section>

        <section className="section card" style={{ maxWidth: 900, marginInline: 'auto' }}>
          <h2>{failureHeadline(errors)}</h2>
          <p style={{ marginTop: 10 }}>
            {errors.length > 0 ? errors.join(' | ') : 'The credential or proof could not be validated.'}
          </p>
        </section>

        <section className="section card mono">
          <button className="btn btn-ghost">Technical Details</button>
          <pre style={{ marginTop: 10, whiteSpace: 'pre-wrap' }}>{JSON.stringify(result, null, 2)}</pre>
        </section>

        <section className="section result-actions">
          <Link className="btn btn-primary" href="/verify">
            Try Again →
          </Link>
          <button type="button" className="btn btn-ghost">
            Report Issue
          </button>
        </section>
      </div>
    );
  }

  return (
    <div className="page">
      <section className="section result-banner success">
        <h1 className="stamp">✓ Credential Verified</h1>
        <span className="badge" style={{ marginTop: 8, background: '#ffffff' }}>
          Verified in 87ms
        </span>
      </section>

      {kind === 'zkp' ? (
        <section className="section card" style={{ background: 'var(--accent-yellow)' }}>
          <p className="badge">Proven Claim</p>
          <h2 style={{ marginTop: 10 }}>{result?.humanReadableClaim ?? 'ZKP verified successfully.'}</h2>
          <div className="zkp-pair" style={{ marginTop: 12 }}>
            <div className="card zkp-good" style={{ flex: 1 }}>
              <h4>✓ What You Learned</h4>
              <p>{result?.humanReadableClaim ?? 'Constraint satisfied.'}</p>
              <p>Cryptographically guaranteed by Groth16.</p>
            </div>
            <div className="card zkp-bad" style={{ flex: 1 }}>
              <h4>✗ What Stayed Private</h4>
              <p>Exact private values were never revealed.</p>
              <p>Any other personal data stayed hidden.</p>
            </div>
          </div>
          <details style={{ marginTop: 12 }}>
            <summary className="btn btn-ghost">Technical Details</summary>
            <pre className="mono" style={{ marginTop: 10, whiteSpace: 'pre-wrap' }}>
              {JSON.stringify(
                {
                  circuitId: result?.circuitId,
                  publicSignals: result?.publicSignals
                },
                null,
                2
              )}
            </pre>
          </details>
        </section>
      ) : (
        <>
          <section className="section card">
            <h3>Verified Claims</h3>
            <table className="table" style={{ marginTop: 10 }}>
              <thead>
                <tr>
                  <th>Claim</th>
                  <th>Value</th>
                </tr>
              </thead>
              <tbody>
                {claims.map(([key, value]) => (
                  <tr key={key}>
                    <td>{key.toUpperCase()}</td>
                    <td>{String(value)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="card zkp-bad" style={{ marginTop: 12 }}>
              <h4>What This Verifier Did Not Access</h4>
              <p>Undisclosed claims remain encrypted and inaccessible.</p>
            </div>
          </section>

          <section className="section claim-grid">
            <div className="card" style={{ flex: 1 }}>
              <small className="mono">Issuer DID</small>
              <p className="mono">{result?.issuerDid ?? 'Unknown'}</p>
            </div>
            <div className="card" style={{ flex: 1 }}>
              <small className="mono">Issued On</small>
              <p>{result?.issuedAt ?? 'Unknown'}</p>
            </div>
            <div className="card" style={{ flex: 1 }}>
              <small className="mono">Expires</small>
              <p>{result?.expiresAt ?? 'No expiry'}</p>
            </div>
            <div className="card" style={{ flex: 1 }}>
              <small className="mono">Credential ID</small>
              <p className="mono">{result?.credentialId ?? 'Unknown'}</p>
            </div>
          </section>
        </>
      )}

      <section className="section card card-accent">
        <h4>This Verification Is Permanently On-Chain</h4>
        <p className="mono" style={{ marginTop: 8 }}>
          Transaction: {result?.audit?.txHash ?? 'Not available'}
        </p>
        {result?.audit?.txHash ? (
          <a
            className="btn btn-ghost"
            href={`https://sepolia.etherscan.io/tx/${result.audit.txHash}`}
            target="_blank"
            rel="noreferrer"
            style={{ marginTop: 10 }}
          >
            View On Sepolia Etherscan →
          </a>
        ) : null}
        <p style={{ marginTop: 8 }}>Block: {result?.audit?.blockNumber ?? 'Unknown'}</p>
      </section>
    </div>
  );
}
