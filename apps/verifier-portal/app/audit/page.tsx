'use client';

import { useEffect, useState } from 'react';

type AuditEvent = {
  credentialIdHash: string;
  verifierDidHash: string;
  purposeHash: string;
  timestamp: number;
  txHash: string;
  blockNumber: number;
};

type AuditResponse = {
  events: AuditEvent[];
  total: number;
  hasMore: boolean;
};

export default function AuditPage(): JSX.Element {
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'ISSUED' | 'VERIFIED' | 'REVOKED'>('ALL');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);

  const loadEvents = async (append: boolean): Promise<void> => {
    setLoading(true);

    try {
      const params = new URLSearchParams();
      if (query) {
        params.set('credentialId', query);
      }
      if (typeFilter !== 'ALL') {
        params.set('type', typeFilter);
      }
      if (from) {
        params.set('from', from);
      }
      if (to) {
        params.set('to', to);
      }
      params.set('offset', String(append ? offset : 0));

      const response = await fetch(`/api/audit?${params.toString()}`);
      const data = (await response.json()) as AuditResponse;

      setEvents((current) => (append ? [...current, ...data.events] : data.events));
      setHasMore(data.hasMore);
      setOffset((append ? offset : 0) + data.events.length);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadEvents(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, typeFilter, from, to]);

  return (
    <div className="page">
      <section className="section">
        <h2>On-Chain Audit Trail</h2>
        <p style={{ marginTop: 8 }}>Every credential verification, permanently recorded.</p>
      </section>

      <section className="section card" style={{ position: 'sticky', top: 92, zIndex: 10 }}>
        <div style={{ display: 'grid', gap: 10 }}>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by credential ID or verifier DID"
          />
          <div className="audit-filters">
            {(['ALL', 'ISSUED', 'VERIFIED', 'REVOKED'] as const).map((filter) => (
              <button
                key={filter}
                type="button"
                className={`btn ${typeFilter === filter ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setTypeFilter(filter)}
              >
                {filter}
              </button>
            ))}
          </div>
          <div className="audit-filters">
            <input type="number" value={from} onChange={(event) => setFrom(event.target.value)} placeholder="From block" />
            <input type="number" value={to} onChange={(event) => setTo(event.target.value)} placeholder="To block" />
          </div>
        </div>
      </section>

      <section className="section" style={{ display: 'grid', gap: 12 }}>
        {events.length === 0 && !loading ? (
          <div className="card" style={{ textAlign: 'center' }}>
            <h3>No Events Found</h3>
          </div>
        ) : null}

        {events.map((event) => (
          <article key={`${event.txHash}-${event.blockNumber}`} className="audit-item verify">
            <div className="audit-filters">
              <span className="badge badge-pending">Verified</span>
              <span>{new Date(event.timestamp * 1000).toLocaleString()}</span>
            </div>
            <p className="mono">Credential: {event.credentialIdHash.slice(0, 20)}...</p>
            <p className="mono">Verifier: {event.verifierDidHash.slice(0, 20)}...</p>
            <a
              className="mono"
              href={`https://sepolia.etherscan.io/tx/${event.txHash}`}
              target="_blank"
              rel="noreferrer"
            >
              View TX →
            </a>
          </article>
        ))}
      </section>

      {hasMore ? (
        <section className="section">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              void loadEvents(true);
            }}
            disabled={loading}
          >
            {loading ? <span className="loading-dots">Loading</span> : 'Load More'}
          </button>
        </section>
      ) : null}
    </div>
  );
}
