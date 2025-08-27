// Main exports for FART (Frontend Action Recording Testkit)
export type { FartConfig } from './config';
export { loadConfig, resolveTestDir } from './config';
export { generateVitestTest } from './recorder';
export { startServer } from './server';
export { withFart, withRecordVisual, RecordingScript } from './plugin';
