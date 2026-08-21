import { startPrinterSimulator } from '../services/printerSimulatorService';

startPrinterSimulator().catch((error) => {
  console.error(error);
  process.exit(1);
});
