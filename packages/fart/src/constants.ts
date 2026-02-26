/**
 * FART (Frontend Action Recording Testkit) Constants
 * Single source of truth for all hard-coded names and IDs
 */

// Element IDs
export const FART_ELEMENT_IDS = {
  ROOT: 'fart-recorder-root',
  TOOLTIP: 'fart-recorder-tooltip',
  CONTAINER: 'fart-recorder-container',
  RECORDER_BUTTON: 'fart-recorder',
  SCREENSHOT_BUTTON: 'fart-screenshot',
  ELEMENT_SELECTOR_OVERLAY: 'fart-element-selector-overlay',
  ACTION_PANEL: 'fart-action-panel',
} as const;

// CSS Class Names
export const FART_CLASS_NAMES = {
  ICON: 'icon',
  RECORDING_PULSE: 'fart-recording-pulse',
} as const;

// Window Global Functions
export const FART_WINDOW_GLOBALS = {
  HIDE_UI: 'fartHideUI',
  SHOW_UI: 'fartShowUI',
  RECORDER: 'fartRecorder',
  EVENTS: 'fartEvents',
  SCREENSHOTS: 'fartScreenshots',
  FILE_UPLOADS: 'fartFileUploads',
  FLUSH_DEBOUNCED_INPUTS: 'fartFlushDebouncedInputs',
  CLEANUP_FILE_LISTENER: 'fartCleanupFileListener',
} as const;

// Server Configuration
export const FART_SERVER = {
  DEFAULT_PORT: 3001,
  DEFAULT_HOST: 'localhost',
  ENDPOINT: '/save-recording',
  GENERATE_ACTION_ENDPOINT: '/generate-action',
  GENERATE_ASSERTION_ENDPOINT: '/generate-assertion',
} as const;

// Timing Constants
export const FART_TIMING = {
  INPUT_DEBOUNCE_DELAY: 500, // ms to wait after last keystroke
  SCREENSHOT_DELAY: 200, // ms to wait before taking screenshot
  UI_TRANSITION_DELAY: 100, // ms for UI transitions
  ACTION_DELAY: 500, // ms to wait after UI actions
} as const;
