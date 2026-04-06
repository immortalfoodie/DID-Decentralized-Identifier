export function parseDateToUnixSeconds(input: string): number {
  const isoLike = `${input}T00:00:00Z`;
  const parsed = Date.parse(isoLike);

  if (Number.isNaN(parsed)) {
    throw new Error('Invalid date format. Use YYYY-MM-DD.');
  }

  return Math.floor(parsed / 1000);
}

export function nowUnixSeconds(): number {
  return Math.floor(Date.now() / 1000);
}

export function nonce(): string {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
