'use client';

import { useEffect, useState, useCallback } from 'react';
import RecordingButton from './components/RecordingButton';
import ElementSelector, { SelectedElement } from './components/ElementSelector';

declare global {
  interface Window {
    fartHideUI: () => void;
    fartShowUI: () => void;
  }
}

const RecordingScript: React.FC = () => {
  const [recording, setRecording] = useState(false);
  const [disabled, setDisabled] = useState(false);
  const [isSelectingElement, setIsSelectingElement] = useState(false);

  useEffect(() => {
    if (process.env.RECORD_VISUAL === 'true' && typeof window !== 'undefined') {
      // Export hide/show functions for screenshot capture
      window.fartHideUI = () => {
        console.log('🙈 Hiding FART UI for screenshot');

        // Hide main container
        const container = document.getElementById('fart-recorder-container');
        if (container) {
          container.style.display = 'none';
        }

        // Hide individual elements (fallback)
        const fartElements = ['fart-recorder', 'fart-screenshot', 'fart-element-selector-overlay'];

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
      };

      window.fartShowUI = () => {
        console.log('👁️ Showing FART UI after screenshot');

        // Show main container
        const container = document.getElementById('fart-recorder-container');
        if (container) {
          container.style.display = 'block';
        }

        // Show individual elements (fallback)
        const fartElements = ['fart-recorder', 'fart-screenshot'];

        fartElements.forEach((id) => {
          const element = document.getElementById(id);
          if (element) {
            element.style.display = 'block';
          }
        });

        // Show any elements with FART-related classes (but not overlay)
        const fartClassElements = document.querySelectorAll('[class*="fart-"]:not(#fart-element-selector-overlay)');
        fartClassElements.forEach((element) => {
          const htmlElement = element as HTMLElement;
          // Only show if it's not the overlay
          if (htmlElement.id !== 'fart-element-selector-overlay') {
            htmlElement.style.display = 'block';
          }
        });
      };

      // Keyboard shortcut backup (Ctrl+Shift+R)
      const handleKeydown = (e: KeyboardEvent) => {
        if (e.ctrlKey && e.shiftKey && e.key === 'R') {
          e.preventDefault();
          const button = document.getElementById('fart-recorder') as HTMLButtonElement;
          if (button && !button.disabled) {
            button.click();
          }
        }
      };

      document.addEventListener('keydown', handleKeydown);

      // Cleanup
      return () => {
        document.removeEventListener('keydown', handleKeydown);
        const recorder = (window as any).fartRecorder;
        if (recorder) {
          recorder();
        }
      };
    }
  }, []);

  if (process.env.RECORD_VISUAL !== 'true') {
    return null;
  }

  const handleClick = async () => {
    if (disabled) return;

    if (!recording) {
      // Start recording
      setRecording(true);
      console.log('🎬 Recording started');

      try {
        const rrweb = await import('rrweb');
        const events: any[] = [];
        const recorder = rrweb.record({
          emit(event) {
            events.push(event);
          },
        });
        (window as any).fartRecorder = recorder;
        (window as any).fartEvents = events;
        (window as any).fartScreenshots = [];
      } catch (error) {
        console.error('Failed to load rrweb:', error);
        setRecording(false);
      }
    } else {
      // Stop recording
      setRecording(false);
      setDisabled(true);

      const recorder = (window as any).fartRecorder;
      const events = (window as any).fartEvents || [];
      const screenshots = (window as any).fartScreenshots || [];

      if (recorder) {
        recorder();
      }
      console.log('🛑 Recording stopped');

      // Prompt for test name after recording is complete
      const testName = prompt('🎬 Enter test name (or Cancel to discard recording):', '');

      // If user cancels or enters empty name, ask for confirmation
      if (testName === null || testName.trim() === '') {
        const confirmCancel = confirm(
          testName === null
            ? '❌ Are you sure you want to cancel and discard this recording?'
            : '⚠️ Test name cannot be empty. Cancel to discard recording or OK to use auto-generated name.'
        );

        if (confirmCancel && testName === null) {
          console.log('🚫 Recording cancelled by user');
          setTimeout(() => {
            setDisabled(false);
          }, 1000);
          return;
        }
      }

      const finalTestName = testName && testName.trim() ? testName.trim() : `test-${Date.now()}`;
      const sanitizedTestName = finalTestName.replace(/[^a-zA-Z0-9-_]/g, '-');

      try {
        const response = await fetch('http://localhost:3001/save-recording', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            url: window.location.href,
            events,
            screenshots,
            localStorage: JSON.stringify(localStorage || {}),
            cookies: document.cookie,
            testName: sanitizedTestName,
          }),
        });

        const result = await response.json();
        console.log('✅ Test generated:', result.file);

        setTimeout(() => {
          setDisabled(false);
        }, 1500);
      } catch (error) {
        console.error('❌ Error saving:', error);
        setDisabled(false);
      }

      (window as any).fartEvents = [];
      (window as any).fartScreenshots = [];
    }
  };

  const handleScreenshot = async () => {
    if (!recording || disabled) return;

    // Start element selection mode
    setIsSelectingElement(true);
  };

  // Handle element selection for screenshot
  const handleElementSelected = useCallback(
    async (elementInfo: SelectedElement) => {
      if (!recording || disabled) return;

      setIsSelectingElement(false);
      console.log('📸 Element selected for screenshot:', elementInfo);

      try {
        // Request screenshot capture (Playwright will handle actual screenshot)
        const timestamp = Date.now();

        const screenshotPlaceholder = `screenshot-placeholder-${timestamp}`;

        const screenshots = (window as any).fartScreenshots || [];

        // Add screenshot checkpoint with element info and actual image data
        screenshots.push({
          timestamp,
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
          screenshotPlaceholder: screenshotPlaceholder, // Placeholder - Playwright will capture actual screenshot
        });

        (window as any).fartScreenshots = screenshots;
        console.log(`📸 Screenshot checkpoint ${screenshots.length} added with element: ${elementInfo.selector}`);
      } catch (error) {
        console.error('Failed to capture element screenshot:', error);
        alert('Failed to capture screenshot. Please try again.');
      }
    },
    [recording, disabled]
  );

  // Handle element selection cancellation
  const handleElementSelectionCancel = useCallback(() => {
    setIsSelectingElement(false);
    console.log('📸 Element selection cancelled');
  }, []);

  return (
    <>
      <RecordingButton recording={recording} disabled={disabled} onClick={handleClick} onScreenshot={handleScreenshot} />
      {isSelectingElement && (
        <ElementSelector isActive={isSelectingElement} onElementSelected={handleElementSelected} onCancel={handleElementSelectionCancel} />
      )}
    </>
  );
};

export default RecordingScript;
