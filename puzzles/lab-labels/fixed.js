import { findSamples, markPrinted } from './samples-db.js';
import { print } from './label-printer.js';

async function printNewLabels() {
  try {
    const samples = await findSamples({ printed: false });
    for (const sample of samples) {
      await print(`${sample.code}\n${sample.patient}\n${sample.takenOn}`);
      await markPrinted(sample.id);
    }
  } catch (error) {
    console.error('Label printing stopped early', error);
  }
}

export function startLabelPrinting() {
  printNewLabels().finally(() => {
    setTimeout(startLabelPrinting, 10_000);
  });
}
