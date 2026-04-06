import { mkdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { appendFile } from 'node:fs/promises';

import type { TransactionRecord } from './types';

const DEFAULT_JOURNAL_PATH = path.resolve(process.cwd(), 'data', 'transaction-journal.ndjson');

function getJournalPath(): string {
  const configured = process.env.TX_JOURNAL_PATH?.trim();
  if (configured && configured.length > 0) {
    return path.resolve(configured);
  }

  return DEFAULT_JOURNAL_PATH;
}

async function ensureParentDirectory(filePath: string): Promise<void> {
  await mkdir(path.dirname(filePath), { recursive: true });
}

export async function appendTransactionRecord(record: TransactionRecord): Promise<void> {
  const journalPath = getJournalPath();
  await ensureParentDirectory(journalPath);

  const serialized = JSON.stringify(record);
  await appendFile(journalPath, `${serialized}\n`, 'utf8');
}

export async function readTransactionRecords(limit: number): Promise<TransactionRecord[]> {
  const journalPath = getJournalPath();

  try {
    await stat(journalPath);
  } catch {
    return [];
  }

  const content = await readFile(journalPath, 'utf8');
  const lines = content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  const parsed: TransactionRecord[] = [];

  for (const line of lines) {
    try {
      parsed.push(JSON.parse(line) as TransactionRecord);
    } catch {
      // Skip malformed lines to keep journal resilient.
    }
  }

  const normalizedLimit = Number.isInteger(limit) && limit > 0 ? limit : 100;
  return parsed.slice(-normalizedLimit).reverse();
}

export function transactionJournalPath(): string {
  return getJournalPath();
}
