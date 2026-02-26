// Main exports for FART (Frontend Action Recording Testkit)
// This is the server-side entry point - use 'fart/client' for client-side code

export type { FartConfig } from './config';
// export { generateTest } from './recorder2';
export { startServer } from './server';

// Re-export client-side code for convenience
export { default as RecordingScript } from './RecordingScript';
export { FART_ELEMENT_IDS, FART_CLASS_NAMES, FART_WINDOW_GLOBALS, FART_SERVER, FART_TIMING } from './constants';
export { hideFartUI, showFartUI, isFartUIElement } from './uiUtils';
