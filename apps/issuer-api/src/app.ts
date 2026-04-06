import cors from 'cors';
import express from 'express';
import helmet from 'helmet';

import { errorHandler } from './middleware/errorHandler';
import { createHealthRouter } from './routes/health';
import { createIssueRouter } from './routes/issue';
import { createProofsRouter } from './routes/proofs';
import { createResolveRouter } from './routes/resolve';
import { createRevokeRouter } from './routes/revoke';
import { createStatusRouter } from './routes/status';
import { createTransactionsRouter } from './routes/transactions';
import type { IssuerApiDependencies } from './types';

export function createApp(deps: IssuerApiDependencies): express.Express {
  const app = express();

  app.use(cors());
  app.use(helmet());
  app.use(express.json({ limit: '2mb' }));

  app.use('/v1/credentials/issue', createIssueRouter(deps));
  app.use('/v1/credentials/revoke', createRevokeRouter(deps));
  app.use('/v1/credentials/status', createStatusRouter(deps));
  app.use('/v1/transactions', createTransactionsRouter(deps));
  app.use('/v1/proofs', createProofsRouter());
  app.use('/v1/did', createResolveRouter(deps));
  app.use('/health', createHealthRouter(deps));

  app.use(errorHandler);

  return app;
}
