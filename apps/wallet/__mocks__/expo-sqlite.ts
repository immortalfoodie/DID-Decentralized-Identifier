type Row = Record<string, unknown>;

const rows: Row[] = [];

function findIndexById(id: string): number {
  return rows.findIndex((item) => item.id === id);
}

export async function openDatabaseAsync(): Promise<{
  execAsync: (sql: string) => Promise<void>;
  runAsync: (sql: string, params?: unknown[]) => Promise<void>;
  getAllAsync: (sql: string) => Promise<Row[]>;
  getFirstAsync: (sql: string, params?: unknown[]) => Promise<Row | null>;
}> {
  return {
    execAsync: async () => Promise.resolve(),
    runAsync: async (sql: string, params: unknown[] = []) => {
      const normalized = sql.toLowerCase();

      if (normalized.includes('insert or replace into credentials')) {
        const nextRow = {
          id: params[0],
          vcJwt: params[1],
          encryptedCid: params[2],
          statusListIndex: params[3],
          credentialType: params[4],
          issuerDid: params[5],
          issuedAt: params[6],
          expiresAt: params[7],
          revoked: params[8],
          meta: params[9],
          createdAt: params[10]
        } as Row;

        const index = findIndexById(String(params[0]));
        if (index === -1) {
          rows.unshift(nextRow);
        } else {
          rows[index] = nextRow;
        }
      }

      if (normalized.includes('delete from credentials')) {
        const index = findIndexById(String(params[0]));
        if (index >= 0) {
          rows.splice(index, 1);
        }
      }

      if (normalized.includes('update credentials set revoked')) {
        const index = findIndexById(String(params[1]));
        if (index >= 0) {
          rows[index].revoked = params[0];
        }
      }
    },
    getAllAsync: async () => rows,
    getFirstAsync: async (_sql: string, params: unknown[] = []) => {
      const index = findIndexById(String(params[0]));
      return index === -1 ? null : rows[index];
    }
  };
}
