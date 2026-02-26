/**
 * FART UI Utilities
 * Reusable functions for showing/hiding FART UI elements
 */

import { FART_ELEMENT_IDS, FART_CLASS_NAMES } from './constants';

/**
 * Hide all FART UI elements from the page
 * Used before taking screenshots to ensure clean captures
 */
export function hideFartUI(): void {
  console.log('🙈 Hiding FART UI');

  // Hide main container
  const container = document.getElementById(FART_ELEMENT_IDS.CONTAINER);
  if (container) {
    container.style.display = 'none';
  }

  // Hide individual elements (fallback)
  const fartElements = [
    FART_ELEMENT_IDS.RECORDER_BUTTON,
    FART_ELEMENT_IDS.SCREENSHOT_BUTTON,
    FART_ELEMENT_IDS.ELEMENT_SELECTOR_OVERLAY,
  ];

  fartElements.forEach((id) => {
    const element = document.getElementById(id);
    if (element) {
      element.style.display = 'none';
    }
  });

  // Hide any elements with FART-related classes
  const fartClassElements = document.querySelectorAll('[class*="fart-"]');
  fartClassElements.forEach((element) => {
    (element as HTMLElement).style.display = 'none';
  });
}

/**
 * Show all FART UI elements on the page
 * Used after taking screenshots to restore the UI
 */
export function showFartUI(): void {
  console.log('👁️ Showing FART UI');

  // Show main container
  const container = document.getElementById(FART_ELEMENT_IDS.CONTAINER);
  if (container) {
    container.style.display = 'block';
  }

  // Show individual elements (fallback)
  const fartElements = [
    FART_ELEMENT_IDS.RECORDER_BUTTON,
    FART_ELEMENT_IDS.SCREENSHOT_BUTTON,
  ];

  fartElements.forEach((id) => {
    const element = document.getElementById(id);
    if (element) {
      element.style.display = 'block';
    }
  });

  // Show any elements with FART-related classes (but not overlay)
  const fartClassElements = document.querySelectorAll(
    `[class*="fart-"]:not(#${FART_ELEMENT_IDS.ELEMENT_SELECTOR_OVERLAY})`
  );
  fartClassElements.forEach((element) => {
    const htmlElement = element as HTMLElement;
    // Only show if it's not the overlay
    if (htmlElement.id !== FART_ELEMENT_IDS.ELEMENT_SELECTOR_OVERLAY) {
      htmlElement.style.display = 'block';
    }
  });
}

/**
 * Generate code to hide FART UI in Playwright context
 * Used in recorder.ts for baseline screenshot generation
 */
export function generateHideFartUICode(): string {
  return `
    // Hide FART UI
    const fartContainer = document.getElementById('${FART_ELEMENT_IDS.CONTAINER}');
    if (fartContainer) fartContainer.style.display = 'none';
    if (typeof (window as any).${FART_ELEMENT_IDS.CONTAINER.replace(/-/g, '_')}HideUI === 'function') {
      (window as any).fartHideUI();
    }
  `.trim();
}

/**
 * Check if an element is part of the FART UI
 * Used to filter out FART elements from recorded actions
 */
export function isFartUIElement(elementId: string | null | undefined, className?: string | null): boolean {
  if (!elementId && !className) return false;

  // Check element ID
  if (elementId) {
    const fartIds = Object.values(FART_ELEMENT_IDS);
    if (fartIds.includes(elementId as any)) {
      return true;
    }
  }

  // Check class name
  if (className) {
    if (className.includes('fart-')) {
      return true;
    }
    const fartClasses = Object.values(FART_CLASS_NAMES);
    if (fartClasses.some(cls => className.includes(cls))) {
      return true;
    }
  }

  return false;
}

