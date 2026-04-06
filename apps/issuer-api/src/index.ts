import type { Server } from 'node:http';

import { createApp } from './app';
import { config } from './config';
import { createDefaultDependencies } from './dependencies';
import { initIPFS, stopIPFS } from './ipfs';

async function bootstrap(): Promise<void> {
  await initIPFS();

  const dependencies = createDefaultDependencies();
  const app = createApp(dependencies);

  const server = app.listen(config.PORT, () => {
    console.log('Issuer API started successfully.');
    console.log(`Port: ${config.PORT}`);
    console.log(`Issuer DID: ${dependencies.issuerDid}`);
    console.log(`Network: ${dependencies.network} (${dependencies.chainId})`);
    console.log(`DIDRegistry: ${config.CONTRACT_DID_REGISTRY}`);
    console.log(`AuditTrail: ${config.CONTRACT_AUDIT_TRAIL}`);
    console.log(`RevocationRegistry: ${config.CONTRACT_REVOCATION_REGISTRY}`);
  });

  attachGracefulShutdown(server);
}

function attachGracefulShutdown(server: Server): void {
  const shutdown = async (signal: NodeJS.Signals): Promise<void> => {
    console.log(`Received ${signal}. Shutting down Issuer API...`);

    server.close(async () => {
      await stopIPFS();
      console.log('Issuer API shutdown complete.');
      process.exit(0);
    });
  };

  process.on('SIGINT', () => {
    void shutdown('SIGINT');
  });

  process.on('SIGTERM', () => {
    void shutdown('SIGTERM');
  });
}

bootstrap().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : 'Unknown startup error';
  console.error(`Issuer API failed to start: ${message}`);
  process.exit(1);
});
