import type { StoredCredential } from '@did-vault/vc-types';
import * as SQLite from 'expo-sqlite';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync('did_vault.db');
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS credentials (
          id TEXT PRIMARY KEY,
          vcJwt TEXT NOT NULL,
          encryptedCid TEXT,
          statusListIndex INTEGER,
          credentialType TEXT,
          issuerDid TEXT,
          issuedAt TEXT,
          expiresAt TEXT,
          revoked INTEGER DEFAULT 0,
          meta TEXT,
          createdAt INTEGER
        );
      `);
      return db;
    })();
  }

  return dbPromise;
}

function parseMeta(metaRaw: string | null): Record<string, unknown> {
  if (!metaRaw) {
    return {};
  }

  try {
    const parsed = JSON.parse(metaRaw) as Record<string, unknown>;
    return parsed;
  } catch {
    return {};
  }
}

export async function saveCredential(credential: StoredCredential): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `
      INSERT OR REPLACE INTO credentials
      (id, vcJwt, encryptedCid, statusListIndex, credentialType, issuerDid, issuedAt, expiresAt, revoked, meta, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
    `,
    [
      credential.id,
      credential.vcJwt,
      credential.encryptedCid,
      credential.statusListIndex,
      credential.credentialType,
      credential.issuerDid,
      credential.issuedAt,
      credential.expiresAt ?? null,
      credential.revoked ? 1 : 0,
      JSON.stringify(credential.meta),
      credential.createdAt
    ]
  );
}

export async function loadCredentials(): Promise<StoredCredential[]> {
  const db = await getDb();
  const rows = (await db.getAllAsync('SELECT * FROM credentials ORDER BY createdAt DESC;')) as Array<{
    id: string;
    vcJwt: string;
    encryptedCid: string;
    statusListIndex: number;
    credentialType: 'AadhaarVC' | 'PANVC';
    issuerDid: string;
    issuedAt: string;
    expiresAt: string | null;
    revoked: number;
    meta: string | null;
    createdAt: number;
  }>;

  return rows.map((row) => ({
    id: row.id,
    vcJwt: row.vcJwt,
    encryptedCid: row.encryptedCid,
    statusListIndex: row.statusListIndex,
    credentialType: row.credentialType,
    issuerDid: row.issuerDid,
    issuedAt: row.issuedAt,
    expiresAt: row.expiresAt ?? undefined,
    revoked: row.revoked === 1,
    meta: parseMeta(row.meta),
    createdAt: row.createdAt
  }));
}

export async function deleteCredential(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM credentials WHERE id = ?;', [id]);
}

export async function getCredential(id: string): Promise<StoredCredential | null> {
  const db = await getDb();
  const row = (await db.getFirstAsync('SELECT * FROM credentials WHERE id = ?;', [id])) as {
    id: string;
    vcJwt: string;
    encryptedCid: string;
    statusListIndex: number;
    credentialType: 'AadhaarVC' | 'PANVC';
    issuerDid: string;
    issuedAt: string;
    expiresAt: string | null;
    revoked: number;
    meta: string | null;
    createdAt: number;
  } | null;

  if (!row) {
    return null;
  }

  return {
    id: row.id,
    vcJwt: row.vcJwt,
    encryptedCid: row.encryptedCid,
    statusListIndex: row.statusListIndex,
    credentialType: row.credentialType,
    issuerDid: row.issuerDid,
    issuedAt: row.issuedAt,
    expiresAt: row.expiresAt ?? undefined,
    revoked: row.revoked === 1,
    meta: parseMeta(row.meta),
    createdAt: row.createdAt
  };
}

export async function updateRevoked(id: string, revoked: boolean): Promise<void> {
  const db = await getDb();
  await db.runAsync('UPDATE credentials SET revoked = ? WHERE id = ?;', [revoked ? 1 : 0, id]);
}
