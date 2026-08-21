import { app } from './app';
import { connectDatabase } from './config/database';
import { env } from './config/env';
import { startPrinterSimulator } from './services/printerSimulatorService';

async function main() {
  await connectDatabase();
  app.listen(env.PORT, async () => {
    console.log(`Solstice API listening on http://localhost:${env.PORT}`);
    await startPrinterSimulator();
  });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
