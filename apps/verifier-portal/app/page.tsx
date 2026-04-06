import Link from 'next/link';

export default function HomePage(): JSX.Element {
  return (
    <div className="page">
      <section className="hero section">
        <div className="scanlines" />
        <div className="hero-grid">
          <div>
            <span className="badge" style={{ background: 'var(--accent-yellow)' }}>
              ◈ Built On Sepolia · W3C Standard
            </span>
            <h1 className="hero-title" style={{ marginTop: 16 }}>
              VERIFY IDENTITY
              <br />
              <span className="highlight">WITHOUT</span>
              <br />
              SEEING IT
            </h1>
            <p className="hero-copy">
              Cryptographically verify credentials and zero-knowledge proofs. Get a definitive yes or no
              without ever accessing personal data.
            </p>
            <div className="hero-cta-row" style={{ marginTop: 16 }}>
              <Link className="btn btn-primary" href="/verify">
                Start Verifying →
              </Link>
              <Link className="btn btn-ghost" href="/how-it-works">
                How It Works
              </Link>
            </div>
            <div className="trust-row" style={{ marginTop: 14 }}>
              <span className="badge">W3C VC Standard</span>
              <span className="badge">Groth16 ZKP</span>
              <span className="badge">Sepolia Testnet</span>
            </div>
          </div>

          <div className="hero-panel">
            <div className="card verification-loop">
              <div className="badge badge-valid">Credential Verified</div>
              <h3 style={{ marginTop: 14 }} className="stamp">
                ✓ VALID PROOF
              </h3>
              <p style={{ marginTop: 10 }}>
                Running cryptographic checks against issuer signature, revocation state and ZKP constraints.
              </p>
              <div style={{ marginTop: 18 }} className="progress-bar-track">
                <div className="progress-bar-fill" />
              </div>
              <p style={{ marginTop: 12 }} className="mono cursor">
                VERIFYING...
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="marquee-strip">
        <div className="marquee-content">
          ZERO KNOWLEDGE PROOFS · DECENTRALIZED IDENTITY · VERIFIABLE CREDENTIALS · ZERO KNOWLEDGE
          PROOFS · DECENTRALIZED IDENTITY · VERIFIABLE CREDENTIALS ·
        </div>
      </div>

      <section className="section">
        <h2 className="section-title">Verification At Scale</h2>
        <div className="stats-grid">
          <article className="stat-card">
            <div className="stat-value">&lt; 100ms</div>
            <div className="stat-label">Verification Time</div>
          </article>
          <article className="stat-card">
            <div className="stat-value">Zero</div>
            <div className="stat-label">Personal Data Stored</div>
          </article>
          <article className="stat-card">
            <div className="stat-value">W3C</div>
            <div className="stat-label">Standards Compliant</div>
          </article>
          <article className="stat-card">
            <div className="stat-value">On-Chain</div>
            <div className="stat-label">Audit Trail</div>
          </article>
        </div>
      </section>

      <section className="section">
        <h2 className="section-title">How It Works</h2>
        <div className="step-grid">
          <article className="card step-card">
            <span className="step-number">01</span>
            <div className="step-icon">⚙</div>
            <h4 style={{ marginTop: 12 }}>Generate ZKP</h4>
            <p style={{ marginTop: 8 }}>
              The holder generates a zero-knowledge proof on their phone proving a fact like age over 18.
            </p>
          </article>
          <article className="card step-card">
            <span className="step-number">02</span>
            <div className="step-icon" style={{ background: 'var(--accent-yellow)' }}>
              QR
            </div>
            <h4 style={{ marginTop: 12 }}>Share QR Proof</h4>
            <p style={{ marginTop: 8 }}>
              The wallet encodes either a VC JWT or ZKP payload in a QR code for selective disclosure.
            </p>
          </article>
          <article className="card step-card">
            <span className="step-number">03</span>
            <div className="step-icon" style={{ background: 'var(--accent-green)' }}>
              ✓
            </div>
            <h4 style={{ marginTop: 12 }}>Verify Cryptographically</h4>
            <p style={{ marginTop: 8 }}>
              Signature, revocation and proof constraints are validated with deterministic yes/no output.
            </p>
          </article>
        </div>
      </section>

      <section className="section">
        <div className="zkp-compare">
          <h2>What Is Zero-Knowledge Proof?</h2>
          <div className="claim-grid" style={{ marginTop: 14 }}>
            <div className="card card-accent" style={{ flex: 1 }}>
              <p>
                Prove you are over 18 without showing your ID. Prove you live in Maharashtra without revealing
                your address.
              </p>
            </div>
            <div className="zkp-pair" style={{ flex: 1 }}>
              <div className="card zkp-box zkp-good">
                <h4>What Verifier Learns</h4>
                <p>Age ≥ 18: YES ✓</p>
                <p>State = Maharashtra: YES ✓</p>
              </div>
              <div className="card zkp-box zkp-bad">
                <h4>What Stays Hidden</h4>
                <p>Date of birth: never revealed</p>
                <p>Full address: never revealed</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
