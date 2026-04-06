'use client';

import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { type ComponentType, useMemo, useState } from 'react';

type QrReaderProps = {
  constraints?: MediaTrackConstraints;
  scanDelay?: number;
  className?: string;
  onResult?: (result: { getText: () => string } | null, error: Error | null) => void;
};

const QrReader = dynamic(
  async () => (await import('react-qr-reader')).QrReader,
  { ssr: false }
) as unknown as ComponentType<QrReaderProps>;

type InputKind = 'jwt' | 'zkp' | 'share-request' | 'unknown';

function detectInputKind(input: string): InputKind {
  if (input.startsWith('ey')) {
    return 'jwt';
  }

  try {
    const parsed = JSON.parse(input) as Record<string, unknown>;
    if (typeof parsed.circuitId === 'string') {
      return 'zkp';
    }

    if (typeof parsed.subjectDid === 'string') {
      return 'share-request';
    }
  } catch {
    return 'unknown';
  }

  return 'unknown';
}

export default function VerifyPage(): JSX.Element {
  const router = useRouter();
  const [tab, setTab] = useState<'scan' | 'paste'>('scan');
  const [cameraDenied, setCameraDenied] = useState(false);
  const [cameraKey, setCameraKey] = useState(0);
  const [input, setInput] = useState('');
  const [verifierDid, setVerifierDid] = useState('');
  const [purpose, setPurpose] = useState('');
  const [contextOpen, setContextOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const inputKind = useMemo(() => detectInputKind(input.trim()), [input]);

  const detectionBadge = useMemo(() => {
    switch (inputKind) {
      case 'jwt':
        return <span className="badge badge-cyan">JWT Credential Detected</span>;
      case 'zkp':
        return <span className="badge badge-purple">ZKP Proof Detected</span>;
      case 'share-request':
        return <span className="badge badge-pending">Share Request Detected</span>;
      default:
        return <span className="badge">Awaiting Input</span>;
    }
  }, [inputKind]);

  const handleVerify = async (): Promise<void> => {
    setSubmitting(true);
    setError(null);

    try {
      let response: Response;
      if (inputKind === 'zkp') {
        response = await fetch('/api/verify-zkp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ payload: JSON.parse(input), verifierDid })
        });
      } else {
        response = await fetch('/api/verify-vc', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ vcJwt: input, verifierDid, purpose })
        });
      }

      const result = (await response.json()) as Record<string, unknown>;
      window.sessionStorage.setItem('did-vault-last-result', JSON.stringify(result));
      const valid = result.valid === true;
      router.push(`/result?status=${valid ? 'success' : 'failure'}&kind=${inputKind === 'zkp' ? 'zkp' : 'vc'}`);
    } catch (verifyError) {
      const message = verifyError instanceof Error ? verifyError.message : 'Verification failed.';
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page">
      <section className="section">
        <h2>Verify A Credential</h2>
        <p style={{ marginTop: 8 }}>Scan a QR code or paste credential data.</p>

        <div className="tab-row">
          <button
            type="button"
            className={`btn tab-button ${tab === 'scan' ? 'active' : 'btn-ghost'}`}
            onClick={() => setTab('scan')}
          >
            SCAN QR CODE
          </button>
          <button
            type="button"
            className={`btn tab-button ${tab === 'paste' ? 'active' : 'btn-ghost'}`}
            onClick={() => setTab('paste')}
          >
            PASTE CREDENTIAL
          </button>
        </div>
      </section>

      <section className="section">
        {tab === 'scan' ? (
          <div className="camera-box card">
            {cameraDenied ? (
              <div className="card" style={{ background: 'var(--accent-coral)', color: '#fff' }}>
                <h3>Camera Access Required</h3>
                <p style={{ marginTop: 8 }}>Open browser settings and allow camera access.</p>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ marginTop: 12 }}
                  onClick={() => {
                    setCameraDenied(false);
                    setCameraKey((value) => value + 1);
                  }}
                >
                  Retry
                </button>
              </div>
            ) : (
              <>
                <QrReader
                  key={cameraKey}
                  constraints={{ facingMode: 'environment' }}
                  scanDelay={300}
                  onResult={(result, cameraErrorResult) => {
                    if (result) {
                      const text = result.getText();
                      setInput(text);
                      setTab('paste');
                    }

                    if (
                      cameraErrorResult &&
                      /NotAllowedError|Permission denied|permission/i.test(cameraErrorResult.message)
                    ) {
                      setCameraDenied(true);
                    }
                  }}
                />
                <div className="scan-frame">
                  <div className="scan-line" />
                </div>
                <p className="mono cursor" style={{ marginTop: 10 }}>
                  SCANNING...
                </p>
              </>
            )}
          </div>
        ) : (
          <div className="card">
            <label htmlFor="credential-input" className="mono" style={{ display: 'block', marginBottom: 8 }}>
              Paste JWT Credential Or ZKP Proof JSON
            </label>
            <textarea
              id="credential-input"
              className="mono"
              rows={10}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Paste JWT or JSON proof payload"
            />
            <div style={{ marginTop: 12 }}>{detectionBadge}</div>
            {error ? (
              <p className="shake" style={{ marginTop: 12, color: 'var(--accent-coral)', fontWeight: 700 }}>
                {error}
              </p>
            ) : null}
            <button
              type="button"
              className="btn btn-primary"
              style={{ marginTop: 14, width: '100%' }}
              onClick={() => {
                void handleVerify();
              }}
              disabled={submitting || input.trim().length === 0}
            >
              {submitting ? <span className="loading-dots">Verifying</span> : 'Verify ->'}
            </button>
          </div>
        )}
      </section>

      <section className="section card">
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => setContextOpen((value) => !value)}
        >
          {contextOpen ? 'v Add Verifier Context' : '> Add Verifier Context'}
        </button>

        {contextOpen ? (
          <div style={{ display: 'grid', gap: 10, marginTop: 12 }}>
            <label>
              Your DID (optional)
              <input value={verifierDid} onChange={(event) => setVerifierDid(event.target.value)} />
            </label>
            <label>
              Purpose Of Verification (optional)
              <input value={purpose} onChange={(event) => setPurpose(event.target.value)} />
            </label>
            <small>This information is written to the on-chain audit trail.</small>
          </div>
        ) : null}
      </section>
    </div>
  );
}
