'use client';

import type { eventWithoutTime, incrementalSnapshotEvent, inputData, mouseInteractionData } from '@rrweb/types';
import { useCallback, useEffect, useRef, useState } from 'react';
import { EventType, IncrementalSource, MouseInteractions } from 'rrweb';
import ActionPanel from './components/ActionPanel';
import ElementHighlighter from './components/ElementHighlighter';
import ElementSelector, { SelectedElement } from './components/ElementSelector';
import RecordingButton from './components/RecordingButton/RecordingButton2';
import SaveTestModal from './components/SaveTestModal';
import TextInputPopup from './components/TextInputPopup';
import { FART_ELEMENT_IDS, FART_SERVER, FART_TIMING } from './constants';
import type { ElementMetadata, LocatorType, RecordedAction, RecordedAssertion } from './types/actions';
import { hideFartUI, showFartUI } from './uiUtils';
import { buildActionFromEvent } from './utils/client-action-builder';

declare global {
  interface Window {
    fartHideUI: () => void;
    fartShowUI: () => void;
  }
}

const isMouseInteractionClick = (event: eventWithoutTime): event is incrementalSnapshotEvent & { data: mouseInteractionData } => {
  return (
    event.type === EventType.IncrementalSnapshot &&
    event.data?.source === IncrementalSource.MouseInteraction &&
    event.data?.type === MouseInteractions.Click
  );
};

const isInputEvent = (event: eventWithoutTime): event is incrementalSnapshotEvent & { data: inputData } => {
  return event.type === EventType.IncrementalSnapshot && event.data?.source === IncrementalSource.Input;
};

/**
 * Deduplicate actions: Remove redundant clicks before fills/file uploads
 * - If filling a text input, remove the click on that input
 * - If uploading a file, remove the click on the dropzone/input
 *
 * Returns: { actions: RecordedAction[], removedMessage: string | null }
 */
const deduplicateActions = (
  actions: RecordedAction[],
  newAction: RecordedAction
): { actions: RecordedAction[]; removedMessage: string | null } => {
  // For file uploads, ALWAYS remove the most recent click (within 5 seconds)
  // This handles any pattern: button->ref.click(), dropzone->click(), etc.
  if (newAction.interaction === 'setInputFiles') {
    let lastClickIndex = -1;
    for (let i = actions.length - 1; i >= 0; i--) {
      const action = actions[i];
      const timeDiff = newAction.timestamp - action.timestamp;
      if (action.interaction === 'click' && timeDiff < 5000) {
        lastClickIndex = i;
        break;
      }
    }

    if (lastClickIndex !== -1) {
      const removed = actions[lastClickIndex];
      const message = `🧹 Removed click on "${removed.locator}" (action #${lastClickIndex + 1}) before file upload`;
      console.log(message);
      return {
        actions: actions.filter((_, index) => index !== lastClickIndex),
        removedMessage: message,
      };
    }
  }

  // For fill actions, remove click on the same element
  if (newAction.interaction === 'fill') {
    let recentClickIndex = -1;
    for (let i = actions.length - 1; i >= 0; i--) {
      const action = actions[i];
      const timeDiff = newAction.timestamp - action.timestamp;
      const isSameElement = action.locatorType === newAction.locatorType && action.locator === newAction.locator;
      const isRecentClick = action.interaction === 'click' && timeDiff < 5000;

      if (isSameElement && isRecentClick) {
        recentClickIndex = i;
        break;
      }
    }

    if (recentClickIndex !== -1) {
      const removed = actions[recentClickIndex];
      const message = `🧹 Removed click on "${removed.locator}" (action #${recentClickIndex + 1}) before fill`;
      console.log(message);
      return {
        actions: actions.filter((_, index) => index !== recentClickIndex),
        removedMessage: message,
      };
    }
  }

  // For select actions, remove ALL recent clicks on the same element (not just one)
  // This handles the pattern: click to open -> click on option -> select value
  if (newAction.interaction === 'select') {
    const clicksToRemove: number[] = [];
    for (let i = actions.length - 1; i >= 0; i--) {
      const action = actions[i];
      const timeDiff = newAction.timestamp - action.timestamp;
      const isSameElement = action.locatorType === newAction.locatorType && action.locator === newAction.locator;
      const isRecentClick = action.interaction === 'click' && timeDiff < 5000;

      if (isSameElement && isRecentClick) {
        clicksToRemove.push(i);
      }
    }

    if (clicksToRemove.length > 0) {
      const message = `🧹 Removed ${clicksToRemove.length} click(s) on "${newAction.locator}" before select`;
      console.log(message);
      return {
        actions: actions.filter((_, index) => !clicksToRemove.includes(index)),
        removedMessage: message,
      };
    }
  }

  // If new action is a fill on the same element as previous fill, replace it
  if (newAction.interaction === 'fill') {
    let recentFillIndex = -1;
    for (let i = actions.length - 1; i >= 0; i--) {
      const action = actions[i];
      const timeDiff = newAction.timestamp - action.timestamp;
      const isSameElement = action.locatorType === newAction.locatorType && action.locator === newAction.locator;
      const isRecentFill = action.interaction === 'fill' && timeDiff < 2000;

      if (isSameElement && isRecentFill) {
        recentFillIndex = i;
        break;
      }
    }

    if (recentFillIndex !== -1) {
      const removed = actions[recentFillIndex];
      const message = `🧹 Replaced previous fill on "${removed.locator}" (action #${recentFillIndex + 1})`;
      console.log(message);
      return {
        actions: actions.filter((_, index) => index !== recentFillIndex),
        removedMessage: message,
      };
    }
  }

  // If new action is a setInputFiles on the same element as previous setInputFiles, replace it
  if (newAction.interaction === 'setInputFiles') {
    let recentUploadIndex = -1;
    for (let i = actions.length - 1; i >= 0; i--) {
      const action = actions[i];
      const timeDiff = newAction.timestamp - action.timestamp;
      const isSameElement = action.locatorType === newAction.locatorType && action.locator === newAction.locator;
      const isRecentUpload = action.interaction === 'setInputFiles' && timeDiff < 2000;

      if (isSameElement && isRecentUpload) {
        recentUploadIndex = i;
        break;
      }
    }

    if (recentUploadIndex !== -1) {
      const removed = actions[recentUploadIndex];
      const message = `🧹 Replaced previous setInputFiles on "${removed.locator}" (action #${recentUploadIndex + 1})`;
      console.log(message);
      return {
        actions: actions.filter((_, index) => index !== recentUploadIndex),
        removedMessage: message,
      };
    }
  }

  // For fill actions on inputs, skip them if they follow setInputFiles, check, or uncheck actions
  if (newAction.interaction === 'fill' && newAction.element?.tagName === 'input') {
    // Check if there's a recent setInputFiles, check, or uncheck on the same element (within last 5 seconds)
    for (let i = actions.length - 1; i >= 0; i--) {
      const action = actions[i];
      const timeDiff = newAction.timestamp - action.timestamp;
      const isSameElement = action.locatorType === newAction.locatorType && action.locator === newAction.locator;

      // Skip fill after file upload
      if (isSameElement && action.interaction === 'setInputFiles' && timeDiff < 5000) {
        const message = `🧹 Skipped fill on file input "${newAction.locator}" (recent setInputFiles exists)`;
        console.log(message);
        return {
          actions,
          removedMessage: message,
        };
      }

      // Skip fill after check/uncheck (checkboxes/radios trigger input events with value "on")
      if (isSameElement && (action.interaction === 'check' || action.interaction === 'uncheck') && timeDiff < 5000) {
        const message = `🧹 Skipped fill on checkbox/radio "${newAction.locator}" (recent ${action.interaction} exists)`;
        console.log(message);
        return {
          actions,
          removedMessage: message,
        };
      }
    }
  }

  return { actions, removedMessage: null };
};

/**
 * Check if an element is part of the FART UI (should not be recorded)
 */
const isFartUIElement = (element: Element | null): boolean => {
  if (!element) return false;

  // Check if element or any parent is a FART container
  let current: Element | null = element;
  while (current) {
    const id = current.id;
    const className = current.className;

    // Check FART element IDs
    if (
      id === FART_ELEMENT_IDS.CONTAINER ||
      id === FART_ELEMENT_IDS.RECORDER_BUTTON ||
      id === FART_ELEMENT_IDS.SCREENSHOT_BUTTON ||
      id === FART_ELEMENT_IDS.ELEMENT_SELECTOR_OVERLAY ||
      id === FART_ELEMENT_IDS.ACTION_PANEL
    ) {
      return true;
    }

    // Check FART class names (for overlay, selector, etc.)
    if (typeof className === 'string') {
      if (
        className.includes('fart-') ||
        className.includes('ElementSelector') ||
        className.includes('ElementHighlighter') ||
        className.includes('RecordingButton') ||
        className.includes('ActionPanel')
      ) {
        return true;
      }
    }

    current = current.parentElement;
  }

  return false;
};

const RecordingScript: React.FC = () => {
  const [recording, setRecording] = useState(false);
  const [disabled, setDisabled] = useState(false);
  const [isSelectingElement, setIsSelectingElement] = useState(false);
  const [selectionMode, setSelectionMode] = useState<'screenshot' | 'waitFor' | 'textAssertion' | null>(null);
  const [actions, setActions] = useState<RecordedAction[]>([]);
  const [assertions, setAssertions] = useState<RecordedAssertion[]>([]);
  const [deduplicationLog, setDeduplicationLog] = useState<Array<{ id: string; message: string; timestamp: number }>>([]);
  const [textInputPopupVisible, setTextInputPopupVisible] = useState(false);
  const [saveTestModalVisible, setSaveTestModalVisible] = useState(false);
  const [textInputPopupPosition, setTextInputPopupPosition] = useState({ x: 0, y: 0 });
  const [pendingTextAssertionElement, setPendingTextAssertionElement] = useState<{
    locatorType: LocatorType;
    locator: string;
    element?: ElementMetadata;
  } | null>(null);
  const [startPath, setStartPath] = useState<string>('/');
  const isSelectingElementRef = useRef(false);
  const textInputPopupVisibleRef = useRef(false);
  const recordingEnabled = process.env.NEXT_PUBLIC_RECORD_VISUAL === 'true' || process.env.RECORD_VISUAL === 'true';

  useEffect(() => {
    isSelectingElementRef.current = isSelectingElement;
  }, [isSelectingElement]);

  useEffect(() => {
    textInputPopupVisibleRef.current = textInputPopupVisible;
  }, [textInputPopupVisible]);

  useEffect(() => {
    if (recordingEnabled && typeof window !== 'undefined') {
      // Export hide/show functions for screenshot capture
      window.fartHideUI = hideFartUI;
      window.fartShowUI = showFartUI;

      // Check if we should start recording after page reload
      const shouldStartRecording = sessionStorage.getItem('fart-start-recording');
      const savedStartPath = sessionStorage.getItem('fart-start-path');

      if (shouldStartRecording === 'true' && savedStartPath) {
        // Clear the flags
        sessionStorage.removeItem('fart-start-recording');

        // Set the start path and begin recording
        setStartPath(savedStartPath);

        // Delay slightly to ensure the page is fully loaded
        setTimeout(() => {
          console.log('🎬 Starting recording after page reload');
          startRecordingSession();
        }, 500);
      }

      // Keyboard shortcut backup (Ctrl+Shift+R)
      const handleKeydown = (e: KeyboardEvent) => {
        if (e.ctrlKey && e.shiftKey && e.key === 'R') {
          e.preventDefault();
          const button = document.getElementById(FART_ELEMENT_IDS.RECORDER_BUTTON) as HTMLButtonElement;
          if (button && !button.disabled) {
            button.click();
          }
        }
      };

      document.addEventListener('keydown', handleKeydown);

      // Cleanup on unmount
      return () => {
        document.removeEventListener('keydown', handleKeydown);

        // Manual cleanup since cleanupRecordingSession is defined later
        const cleanupFocusListeners = (window as any).fartCleanupFocusListeners;
        if (cleanupFocusListeners) {
          cleanupFocusListeners();
        }

        const cleanupFileListener = (window as any).fartCleanupFileListener;
        if (cleanupFileListener) {
          cleanupFileListener();
        }

        const flushDebouncedInputs = (window as any).fartFlushDebouncedInputs;
        if (flushDebouncedInputs) {
          flushDebouncedInputs();
        }

        const recorder = (window as any).fartRecorder;
        if (recorder) {
          try {
            recorder();
          } catch (error) {
            console.warn('Error stopping recorder on unmount:', error);
          }
        }
      };
    }
  }, [recordingEnabled]);

  if (!recordingEnabled) {
    return null;
  }

  const handleClick = async () => {
    console.log('🖱️ Recording button clicked', { disabled, recording });
    if (disabled) {
      console.log('⚠️ Click ignored - button is disabled');
      return;
    }

    if (!recording) {
      // Capture only the path (pathname + search + hash) from current URL
      const currentPath = window.location.pathname + window.location.search + window.location.hash;
      setStartPath(currentPath);
      console.log('📍 Captured starting path:', currentPath);

      // Reload the page to establish the starting point
      console.log('🔄 Reloading page to establish starting point...');
      window.location.reload();

      // The recording will actually start after the reload
      // We'll need to set a flag in sessionStorage to continue after reload
      sessionStorage.setItem('fart-start-recording', 'true');
      sessionStorage.setItem('fart-start-path', currentPath);
      return;
    } else {
      // Stop recording
      setRecording(false);
      setDisabled(true);

      // Perform comprehensive cleanup
      cleanupRecordingSession();

      const events = (window as any).fartEvents || [];
      const screenshots = (window as any).fartScreenshots || [];
      const fileUploads = (window as any).fartFileUploads || [];

      console.log('🛑 Recording stopped');
      console.log('📊 Recording data:', {
        events: events.length,
        screenshots: screenshots.length,
        fileUploads: fileUploads.length,
        screenshotsContent: screenshots,
        fileUploadsContent: fileUploads,
      });

      // Clear the start path from sessionStorage
      sessionStorage.removeItem('fart-start-path');

      // Show the save test modal
      setSaveTestModalVisible(true);
    }
  };

  const startRecordingSession = useCallback(async () => {
    setRecording(true);
    console.log('🎬 Recording started');

    try {
      const rrweb = await import('rrweb');
      const events: any[] = [];

      // Input debouncing state
      const inputDebounceMap = new Map();
      const DEBOUNCE_DELAY = FART_TIMING.INPUT_DEBOUNCE_DELAY;

      // Track which elements have been focused by the user
      const focusedElements = new Set<Element>();

      // Listen for focus events to track user-initiated interactions
      const handleFocus = (e: FocusEvent) => {
        const target = e.target as Element;
        if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
          focusedElements.add(target);
          console.log('👁️ Element focused by user:', target.tagName, target.getAttribute('data-testid') || target.id);
        }
      };

      // Listen for blur events to clean up
      const handleBlur = (e: FocusEvent) => {
        const target = e.target as Element;
        // We keep the element in the set for a short time in case there are delayed input events
        setTimeout(() => {
          focusedElements.delete(target);
        }, 1000);
      };

      document.addEventListener('focus', handleFocus, true);
      document.addEventListener('blur', handleBlur, true);

      const recorder = rrweb.record({
        emit(event: eventWithoutTime) {
          // Skip mouse move events
          if (event.type === EventType.IncrementalSnapshot && event.data?.source === IncrementalSource.MouseMove) {
            return;
          }

          // Skip meta events
          if (event.type === EventType.Meta) {
            return;
          }

          // Pause recording entirely while the user is selecting an element for a screenshot or entering text for assertion
          if (isSelectingElementRef.current || textInputPopupVisibleRef.current) {
            if (event.type === EventType.FullSnapshot) {
              // Drop full snapshots while paused
              return;
            }

            console.log('⏸️ Recording paused during element selection or text input popup');
            return;
          }

          // Log full snapshots for debugging
          if (event.type === EventType.FullSnapshot) {
            console.log('📝 rrweb fullsnapshot event captured:', event);
            events.push(event);
            return;
          }

          // Handle interaction events (clicks and inputs)
          if (isInputEvent(event) || isMouseInteractionClick(event)) {
            console.log('📝 rrweb interaction event captured:', event);
            const elementId = event.data.id;
            const domElement = rrweb.record.mirror.getNode(elementId) as Element;

            if (elementId && domElement) {
              // Skip FART UI elements
              if (isFartUIElement(domElement)) {
                console.log('⚠️ Skipping FART UI element interaction');
                return;
              }

              // For input events, check if element was focused by user
              if (isInputEvent(event)) {
                // Only record input if the element was actually focused by the user
                if (!focusedElements.has(domElement)) {
                  console.log('⚠️ Skipping input event - element not focused by user (likely programmatic change)');
                  return;
                }

                // Clear any existing timeout for this element
                if (inputDebounceMap.has(elementId)) {
                  clearTimeout(inputDebounceMap.get(elementId).timeoutId);
                }

                // Store the latest event and set a new timeout
                inputDebounceMap.set(elementId, {
                  latestEvent: event,
                  domElement,
                  timeoutId: setTimeout(async () => {
                    // Process the final input event after debounce delay
                    const debouncedData = inputDebounceMap.get(elementId);
                    if (debouncedData) {
                      events.push(debouncedData.latestEvent);
                      inputDebounceMap.delete(elementId);
                      console.log(
                        `📝 Debounced input event for element ${elementId} with final value: "${
                          debouncedData.latestEvent.data?.text || debouncedData.latestEvent.data?.value || ''
                        }"`
                      );

                      // Build action from event and DOM element
                      const action = buildActionFromEvent(debouncedData.latestEvent, debouncedData.domElement);
                      if (action) {
                        await sendActionToServer(action);
                      }
                    }
                  }, DEBOUNCE_DELAY),
                });

                return; // Don't immediately process input events
              }

              // For click events, process immediately
              if (isMouseInteractionClick(event)) {
                // Skip clicks on hidden file inputs - they're handled by the change event
                if (domElement instanceof HTMLInputElement && domElement.type === 'file') {
                  console.log('📎 Skipping click on file input - will be handled by change event');
                  return;
                }

                events.push(event);

                // Build action from event and DOM element
                const action = buildActionFromEvent(event, domElement);
                if (action) {
                  sendActionToServer(action).catch((error) => {
                    console.error('Failed to process click event:', error);
                  });
                }
                return;
              }
            }
          }

          // For all other events, push immediately
          events.push(event);
        },
      });

      // Store cleanup function for focus/blur listeners
      (window as any).fartCleanupFocusListeners = () => {
        document.removeEventListener('focus', handleFocus, true);
        document.removeEventListener('blur', handleBlur, true);
        focusedElements.clear();
      };

      // Helper function to send action to server for validation/enrichment
      const sendActionToServer = async (action: RecordedAction) => {
        try {
          const serverUrl = `http://${FART_SERVER.DEFAULT_HOST}:${FART_SERVER.DEFAULT_PORT}${FART_SERVER.GENERATE_ACTION_ENDPOINT}`;
          const response = await fetch(serverUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action }),
          });

          if (!response.ok) {
            throw new Error(`Server responded with ${response.status}`);
          }

          const { action: enrichedAction } = await response.json();
          console.log('✅ Action validated:', enrichedAction);

          // Add action to state with deduplication
          setActions((prev) => {
            const { actions: deduplicated, removedMessage } = deduplicateActions(prev, enrichedAction);

            // Log to deduplication log if something was removed
            if (removedMessage) {
              setDeduplicationLog((prevLog) => [...prevLog, { id: `dedup-${Date.now()}`, message: removedMessage, timestamp: Date.now() }]);
            }

            return [...deduplicated, enrichedAction];
          });
        } catch (error) {
          console.error('❌ Failed to validate action:', error);
          // Still add the action even if server validation fails, with deduplication
          setActions((prev) => {
            const { actions: deduplicated, removedMessage } = deduplicateActions(prev, action);

            // Log to deduplication log if something was removed
            if (removedMessage) {
              setDeduplicationLog((prevLog) => [...prevLog, { id: `dedup-${Date.now()}`, message: removedMessage, timestamp: Date.now() }]);
            }

            return [...deduplicated, action];
          });
        }
      };

      // Cleanup function to flush any pending debounced events when recording stops
      (window as any).fartFlushDebouncedInputs = () => {
        inputDebounceMap.forEach((debouncedData, elementId) => {
          clearTimeout(debouncedData.timeoutId);
          events.push(debouncedData.latestEvent);
          console.log(`📝 Flushed debounced input for element ${elementId} on recording stop`);
        });
        inputDebounceMap.clear();
      };

      (window as any).fartRecorder = recorder;
      (window as any).fartEvents = events;
      // Preserve existing data if continuing recording
      (window as any).fartScreenshots = (window as any).fartScreenshots || [];
      (window as any).fartFileUploads = (window as any).fartFileUploads || [];

      // Track last processed file upload to prevent duplicates
      const lastFileUpload = new Map<HTMLInputElement, { timestamp: number; fileNames: string }>();

      // Listen for file uploads
      const handleFileUpload = async (event: Event) => {
        const input = event.target as HTMLInputElement;
        if (input.type === 'file' && input.files && input.files.length > 0) {
          console.log('📎 File upload detected:', input.files.length, 'file(s)');

          const files = Array.from(input.files);
          const fileNames = files.map((f) => f.name).join(',');
          const now = Date.now();

          // Check if we already processed this exact file upload recently (within 1 second)
          const last = lastFileUpload.get(input);
          if (last && last.fileNames === fileNames && now - last.timestamp < 1000) {
            console.log('📎 Skipping duplicate file upload event');
            return;
          }

          // Record this upload
          lastFileUpload.set(input, { timestamp: now, fileNames });
          const uploadData = {
            timestamp: Date.now(),
            eventIndex: events.length,
            selector: getSelector(input),
            files: [] as any[],
          };

          // Read each file
          for (const file of files) {
            try {
              const fileData = await readFileAsBase64(file);
              uploadData.files.push({
                name: file.name,
                type: file.type,
                size: file.size,
                data: fileData,
              });
              console.log(`📎 Captured file: ${file.name} (${file.size} bytes)`);
            } catch (error) {
              console.error('Failed to read file:', file.name, error);
            }
          }

          (window as any).fartFileUploads.push(uploadData);
          console.log(`📎 Total file uploads: ${(window as any).fartFileUploads.length}`);

          // Create a setInputFiles action manually
          const fileNamesList = files.map((f) => f.name).join(', ');

          // Build locator
          const testId = input.getAttribute('data-testid');
          let locatorType: 'data-testid' | 'id' | 'className' | 'css' = 'css';
          let locator = getSelector(input);

          if (testId) {
            locatorType = 'data-testid';
            locator = testId;
          } else if (input.id) {
            locatorType = 'id';
            locator = input.id;
          } else if (input.className) {
            locatorType = 'className';
            const firstClass = input.className.split(' ')[0];
            if (firstClass) {
              locator = firstClass;
            }
          }

          const setInputFilesAction: RecordedAction = {
            id: `setinputfiles-${Date.now()}`,
            timestamp: Date.now(),
            locatorType,
            locator,
            interaction: 'setInputFiles',
            value: fileNamesList,
            element: {
              tagName: input.tagName.toLowerCase(),
              id: input.id || undefined,
              testId: testId || undefined,
              className: input.className || undefined,
              textContent: input.textContent?.trim() || undefined,
            },
          };

          console.log(`📎 Creating setInputFiles action for ${fileNamesList}`);
          await sendActionToServer(setInputFilesAction);
        }
      };

      // Helper to read file as base64
      const readFileAsBase64 = (file: File): Promise<string> => {
        return new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
      };

      // Helper to get selector for an element
      const getSelector = (element: HTMLElement): string => {
        if (element.id) return `#${element.id}`;
        if (element.getAttribute('data-testid')) return `[data-testid="${element.getAttribute('data-testid')}"]`;
        const name = element.getAttribute('name');
        if (name) return `[name="${name}"]`;
        return `input[type="file"]`;
      };

      // Add event listener for file inputs
      document.addEventListener('change', handleFileUpload, true);

      // Store cleanup function
      (window as any).fartCleanupFileListener = () => {
        document.removeEventListener('change', handleFileUpload, true);
      };
    } catch (error) {
      console.error('Failed to load rrweb:', error);
      setRecording(false);
    }
  }, []); // Empty deps - only uses stable setters

  /**
   * Centralized cleanup function to remove all event listeners and reset state
   */
  const cleanupRecordingSession = useCallback(() => {
    console.log('🧹 Cleaning up recording session...');

    // Clean up focus/blur listeners
    const cleanupFocusListeners = (window as any).fartCleanupFocusListeners;
    if (cleanupFocusListeners) {
      cleanupFocusListeners();
      (window as any).fartCleanupFocusListeners = undefined;
    }

    // Clean up file upload listener (THIS WAS NEVER CALLED BEFORE!)
    const cleanupFileListener = (window as any).fartCleanupFileListener;
    if (cleanupFileListener) {
      cleanupFileListener();
      (window as any).fartCleanupFileListener = undefined;
    }

    // Flush any pending debounced inputs
    const flushDebouncedInputs = (window as any).fartFlushDebouncedInputs;
    if (flushDebouncedInputs) {
      flushDebouncedInputs();
      (window as any).fartFlushDebouncedInputs = undefined;
    }

    // Stop rrweb recorder
    const recorder = (window as any).fartRecorder;
    if (recorder) {
      try {
        recorder();
      } catch (error) {
        console.warn('Error stopping recorder:', error);
      }
      (window as any).fartRecorder = undefined;
    }

    console.log('✅ Recording session cleanup complete');
  }, []);

  const handleSaveTest = useCallback(
    async (testName: string) => {
      setSaveTestModalVisible(false);

      const events = (window as any).fartEvents || [];
      const screenshots = (window as any).fartScreenshots || [];
      const fileUploads = (window as any).fartFileUploads || [];

      // User provided a test name, save the test
      const sanitizedTestName = testName.replace(/[^a-zA-Z0-9-_]/g, '-');

      try {
        const serverUrl = `http://${FART_SERVER.DEFAULT_HOST}:${FART_SERVER.DEFAULT_PORT}${FART_SERVER.ENDPOINT}`;

        const response = await fetch(serverUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            startPath,
            actions, // Send the RecordedAction[] we built on the client
            events, // Keep for backward compatibility (can remove later)
            screenshots,
            fileUploads,
            localStorage: JSON.stringify(localStorage || {}),
            cookies: document.cookie,
            testName: sanitizedTestName,
          }),
        });

        const result = await response.json();
        console.log('✅ Test generated:', result.file);
      } catch (error) {
        console.error('❌ Error saving:', error);
      }

      // Clear all window globals
      (window as any).fartEvents = [];
      (window as any).fartScreenshots = [];
      (window as any).fartFileUploads = [];

      // Clear actions and assertions after saving
      setActions([]);
      setAssertions([]);

      // Navigate back to the start URL to reset the app state
      const savedStartPath = sessionStorage.getItem('fart-start-path') || '/';
      console.log(`🔄 Navigating back to start URL after save: ${savedStartPath}`);
      setTimeout(() => {
        window.location.href = savedStartPath;
      }, 500);
    },
    [actions, startPath]
  );

  const handleContinueTest = useCallback(() => {
    setSaveTestModalVisible(false);
    console.log('▶️ Continuing test recording');

    // Clean up old session before starting new one
    cleanupRecordingSession();

    // Start a fresh recording session
    setRecording(false); // Reset first

    setTimeout(() => {
      startRecordingSession();
      setDisabled(false);
    }, 100);
  }, [cleanupRecordingSession, startRecordingSession]);

  const handleCancelTest = useCallback(() => {
    setSaveTestModalVisible(false);
    console.log('🚫 Recording cancelled by user - resetting all actions');

    // Perform cleanup
    cleanupRecordingSession();

    // Clear all recording data
    (window as any).fartEvents = [];
    (window as any).fartScreenshots = [];
    (window as any).fartFileUploads = [];

    // Clear actions and assertions
    setActions([]);
    setAssertions([]);

    // Navigate back to the start URL to reset the app state
    const savedStartPath = sessionStorage.getItem('fart-start-path') || '/';
    console.log(`🔄 Navigating back to start URL after cancel: ${savedStartPath}`);
    setTimeout(() => {
      window.location.href = savedStartPath;
    }, 500);
  }, [cleanupRecordingSession]);

  const handleScreenshot = async () => {
    if (!recording || disabled) return;

    // Start element selection mode for screenshot
    setSelectionMode('screenshot');
    setIsSelectingElement(true);
  };

  const handleWaitFor = async () => {
    if (!recording || disabled) return;

    // Start element selection mode for waitFor
    setSelectionMode('waitFor');
    setIsSelectingElement(true);
  };

  const handleTextAssertion = async () => {
    if (!recording || disabled) return;

    // Start element selection mode for text assertion
    setSelectionMode('textAssertion');
    setIsSelectingElement(true);
  };

  // Handle element selection for screenshot, waitFor, or text assertion
  const handleElementSelected = useCallback(
    async (elementInfo: SelectedElement) => {
      if (!recording || disabled) return;

      const currentMode = selectionMode;
      setIsSelectingElement(false);
      setSelectionMode(null);

      console.log(`📍 Element selected for ${currentMode}:`, elementInfo);

      try {
        // Use the same selector priority logic as actions for consistency
        const element = elementInfo.element;
        const testId = element.getAttribute('data-testid') || undefined;
        let locatorType: 'data-testid' | 'id' | 'className' | 'css' = 'css';
        let locator = elementInfo.selector;

        // Priority 1: ID
        if (element.id) {
          locatorType = 'id';
          locator = element.id;
        }
        // Priority 2: Pattern-matched attributes (data-*, aria-label, placeholder, etc.)
        else {
          let found = false;
          const { DEFAULT_SELECTOR_ATTRIBUTES, getMatchingAttributes, getSelectorValue } = await import('./selectorConfig');

          for (const pattern of DEFAULT_SELECTOR_ATTRIBUTES) {
            // Skip 'text' pattern - it's lower priority than className
            if (pattern === 'text') continue;

            const matchingAttrs = getMatchingAttributes(element, pattern);
            if (matchingAttrs.length > 0) {
              const attrName = matchingAttrs[0];
              const value = getSelectorValue(element, attrName);

              if (value) {
                if (attrName === 'data-testid') {
                  locatorType = 'data-testid';
                  locator = value;
                } else {
                  locatorType = 'css';
                  locator = `[${attrName}="${value}"]`;
                }
                found = true;
                break;
              }
            }
          }

          // Priority 3: className (if no pattern matched)
          if (!found && elementInfo.className) {
            const firstClass = elementInfo.className.split(' ').find(Boolean);
            if (firstClass) {
              locatorType = 'className';
              locator = firstClass;
              found = true;
            }
          }

          // Priority 4: text (lowest priority)
          if (!found) {
            const textContent = element.textContent?.trim();
            if (textContent && textContent.length > 0 && textContent.length <= 50) {
              locatorType = 'css';
              locator = `text='${textContent.replace(/'/g, "\\'")}'`;
            }
          }
        }

        // Handle based on mode
        if (currentMode === 'waitFor') {
          // Create waitFor action
          const waitForAction: RecordedAction = {
            id: `waitfor-${Date.now()}`,
            timestamp: Date.now(),
            locatorType,
            locator,
            interaction: 'waitFor',
            element: {
              tagName: elementInfo.tagName,
              id: elementInfo.id,
              testId: testId,
              className: elementInfo.className,
              textContent: elementInfo.textContent,
            },
          };

          setActions((prev) => [...prev, waitForAction]);
          console.log(`⏰ WaitFor action added successfully`);
          return;
        }

        if (currentMode === 'textAssertion') {
          // Show text input popup
          const rect = elementInfo.element.getBoundingClientRect();
          setTextInputPopupPosition({ x: rect.left, y: rect.bottom + 10 });
          setPendingTextAssertionElement({
            locatorType,
            locator,
            element: {
              tagName: elementInfo.tagName,
              id: elementInfo.id,
              testId: testId,
              className: elementInfo.className,
              textContent: elementInfo.textContent,
            },
          });
          setTextInputPopupVisible(true);
          return;
        }

        // Default: screenshot mode

        // Capture client-side screenshot using html2canvas
        const html2canvas = (await import('html2canvas')).default;

        // Hide FART UI before screenshot
        hideFartUI();
        await new Promise((resolve) => setTimeout(resolve, 100)); // Brief delay for UI to hide

        const canvas = await html2canvas(elementInfo.element as HTMLElement, {
          backgroundColor: null,
          logging: false,
          scale: 2, // Higher quality
        });

        // Show FART UI again
        showFartUI();

        const screenshotDataUrl = canvas.toDataURL('image/png');
        console.log('📸 Client-side screenshot captured');

        // Create screenshot action
        const screenshotAction: RecordedAction = {
          id: `screenshot-${Date.now()}`,
          timestamp: Date.now(),
          locatorType,
          locator,
          interaction: 'screenshot',
          screenshot: screenshotDataUrl,
          element: {
            tagName: elementInfo.tagName,
            id: elementInfo.id,
            testId: testId,
            className: elementInfo.className,
            textContent: elementInfo.textContent,
          },
        };

        // Add screenshot action to actions list (chronologically)
        setActions((prev) => [...prev, screenshotAction]);

        // Also keep the old screenshot format for backward compatibility with test generation
        if (!(window as any).fartScreenshots) {
          (window as any).fartScreenshots = [];
        }

        (window as any).fartScreenshots.push({
          timestamp: screenshotAction.timestamp,
          eventIndex: (window as any).fartEvents?.length || 0,
          type: 'screenshot-checkpoint',
          element: {
            selector: elementInfo.selector,
            tagName: elementInfo.tagName,
            id: elementInfo.id,
            className: elementInfo.className,
            textContent: elementInfo.textContent,
            rect: {
              left: elementInfo.rect.left,
              top: elementInfo.rect.top,
              width: elementInfo.rect.width,
              height: elementInfo.rect.height,
            },
          },
          screenshotData: screenshotDataUrl,
        });

        console.log(`📸 Screenshot action added successfully`);
      } catch (error) {
        console.error('❌ Failed to capture screenshot:', error);
        alert(`Failed to capture screenshot: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    },
    [recording, disabled, selectionMode]
  );

  // Handle element selection cancellation
  const handleElementSelectionCancel = useCallback(() => {
    setIsSelectingElement(false);
    setSelectionMode(null);
    console.log('📸 Element selection cancelled');
  }, []);

  // Handle text assertion confirmation
  const handleTextAssertionConfirm = useCallback(
    (text: string) => {
      if (!pendingTextAssertionElement) return;

      const textAssertionAction: RecordedAction = {
        id: `text-assertion-${Date.now()}`,
        timestamp: Date.now(),
        locatorType: pendingTextAssertionElement.locatorType,
        locator: pendingTextAssertionElement.locator,
        interaction: 'assertText',
        value: text,
        element: pendingTextAssertionElement.element,
      };

      setActions((prev) => [...prev, textAssertionAction]);
      setTextInputPopupVisible(false);
      setPendingTextAssertionElement(null);
      console.log(`📝 Text assertion action added successfully`);
    },
    [pendingTextAssertionElement]
  );

  // Handle text assertion cancellation
  const handleTextAssertionCancel = useCallback(() => {
    setTextInputPopupVisible(false);
    setPendingTextAssertionElement(null);
    console.log('📝 Text assertion cancelled');
  }, []);

  // ActionPanel handlers
  const handleActionUpdate = useCallback((id: string, updates: Partial<RecordedAction>) => {
    setActions((prev) => prev.map((action) => (action.id === id ? { ...action, ...updates } : action)));
  }, []);

  const handleActionDelete = useCallback((id: string) => {
    setActions((prev) => prev.filter((action) => action.id !== id));
  }, []);

  const handleActionsReorder = useCallback((reorderedActions: RecordedAction[]) => {
    setActions(reorderedActions);
  }, []);

  const handleGenerateTest = useCallback(() => {
    const testName = prompt('🎬 Enter test name:', '');
    if (testName === null) {
      return;
    }

    const finalTestName = testName.trim() || `test-${Date.now()}`;
    console.log('🧪 Generating test with actions:', actions);
    console.log('📝 Test name:', finalTestName);

    // TODO: Implement test generation from actions
    alert(`Test generation not yet implemented. Would generate test "${finalTestName}" with ${actions.length} actions.`);
  }, [actions]);

  const handleClearAll = useCallback(() => {
    if (confirm('Are you sure you want to clear all recorded actions and assertions?')) {
      setActions([]);
      setAssertions([]);
      console.log('🗑️ All actions and assertions cleared');
    }
  }, []);

  return (
    <div id="fart-recorder-root">
      <RecordingButton
        recording={recording}
        disabled={disabled}
        onClick={handleClick}
        onScreenshot={handleScreenshot}
        onWaitFor={handleWaitFor}
        onTextAssertion={handleTextAssertion}
      />
      {isSelectingElement && (
        <ElementSelector isActive={isSelectingElement} onElementSelected={handleElementSelected} onCancel={handleElementSelectionCancel} />
      )}
      {/* Show element highlighter during recording (but not during screenshot selection) */}
      <ElementHighlighter isActive={recording && !isSelectingElement} />
      <TextInputPopup
        isVisible={textInputPopupVisible}
        elementTextContent={pendingTextAssertionElement?.element?.textContent}
        position={textInputPopupPosition}
        onConfirm={handleTextAssertionConfirm}
        onCancel={handleTextAssertionCancel}
      />
      <SaveTestModal isVisible={saveTestModalVisible} onSave={handleSaveTest} onContinue={handleContinueTest} onCancel={handleCancelTest} />
      <ActionPanel
        actions={actions}
        assertions={assertions}
        deduplicationLog={deduplicationLog}
        onActionUpdate={handleActionUpdate}
        onActionDelete={handleActionDelete}
        onActionsReorder={handleActionsReorder}
        onGenerateTest={handleGenerateTest}
        onClearAll={handleClearAll}
        isVisible={recording}
      />
    </div>
  );
};

export default RecordingScript;
