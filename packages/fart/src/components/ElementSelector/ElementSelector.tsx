'use client';

import React, { useEffect, useState, useCallback, useRef } from 'react';
import { elementHasGoodSelector, generateSelectorString } from '../../selectorConfig';

const shouldSkipElement = (element: HTMLElement | null): boolean => {
  if (!element) return true;

  return Boolean(
    element.closest('#fart-recorder-root') ||
      element.closest('#fart-recorder-tooltip') ||
      element.closest('#fart-element-selector-overlay') ||
      element.closest('#fart-recorder-container') ||
      element.id === 'fart-recorder' ||
      element.id === 'fart-screenshot' ||
      element.id === 'fart-recorder-tooltip'
  );
};


export interface SelectedElement {
  element: HTMLElement;
  selector: string;
  tagName: string;
  id?: string;
  className?: string;
  textContent?: string;
  rect: DOMRect;
}

interface ElementSelectorProps {
  isActive: boolean;
  onElementSelected: (elementInfo: SelectedElement) => void;
  onCancel: () => void;
}

const UNSELECTABLE_MESSAGE =
  'Element needs an id, class name, data-testid, aria-label, placeholder, or text content. Hover an ancestor or update the markup.';

const ElementSelector: React.FC<ElementSelectorProps> = ({ isActive, onElementSelected, onCancel }) => {
  const [hoveredElement, setHoveredElement] = useState<SelectedElement | null>(null);
  const [currentElement, setCurrentElement] = useState<HTMLElement | null>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [selectionWarning, setSelectionWarning] = useState<string | null>(null);

  const elementHasAllowedSelector = useCallback((element: HTMLElement | null): boolean => {
    if (!element) return false;
    return elementHasGoodSelector(element);
  }, []);

  const findSelectableAncestor = useCallback(
    (element: HTMLElement | null): HTMLElement | null => {
      let current: HTMLElement | null = element;

      while (current && current !== document.body) {
        if (shouldSkipElement(current)) {
          current = current.parentElement;
          continue;
        }

        if (elementHasAllowedSelector(current)) {
          return current;
        }

        current = current.parentElement;
      }

      return null;
    },
    [elementHasAllowedSelector]
  );

  const findSelectableDescendant = useCallback(
    (element: HTMLElement | null): HTMLElement | null => {
      if (!element) {
        return null;
      }

      const queue: HTMLElement[] = Array.from(element.children) as HTMLElement[];

      while (queue.length > 0) {
        const candidate = queue.shift();
        if (!candidate) {
          continue;
        }

        if (shouldSkipElement(candidate)) {
          queue.push(...(Array.from(candidate.children) as HTMLElement[]));
          continue;
        }

        if (elementHasAllowedSelector(candidate)) {
          return candidate;
        }

        queue.push(...(Array.from(candidate.children) as HTMLElement[]));
      }

      return null;
    },
    [elementHasAllowedSelector]
  );

  // Generate a selector using shared logic from selectorConfig
  const generateSelectorForElement = useCallback((element: HTMLElement): string => {
    return generateSelectorString(element);
  }, []);

  // Create element info from DOM element
  const createElementInfo = useCallback(
    (element: HTMLElement): SelectedElement => {
      const rect = element.getBoundingClientRect();
      const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
      const scrollLeft = window.pageXOffset || document.documentElement.scrollLeft;

      // Safely extract className
      let classNameStr: string | undefined;
      if (element.className) {
        if (typeof element.className === 'string') {
          classNameStr = element.className || undefined;
        } else if (typeof element.className === 'object' && 'baseVal' in element.className) {
          classNameStr = (element.className as SVGAnimatedString).baseVal || undefined;
        } else {
          classNameStr = String(element.className) || undefined;
        }
      }

      return {
        element,
        selector: generateSelectorForElement(element),
        tagName: element.tagName.toLowerCase(),
        id: element.id || undefined,
        className: classNameStr,
        textContent: element.textContent?.trim().slice(0, 50) || undefined,
        rect: new DOMRect(rect.left + scrollLeft, rect.top + scrollTop, rect.width, rect.height),
      };
    },
    [generateSelectorForElement]
  );

  // Handle mouse move to highlight elements
  const handleMouseMove = useCallback(
    (event: MouseEvent) => {
      if (!isActive) return;

      const target = event.target as HTMLElement;

      if (!target || shouldSkipElement(target)) {
        setHoveredElement(null);
        setCurrentElement(null);
        setSelectionWarning(null);
        return;
      }

      const selectableElement = findSelectableAncestor(target);

      if (!selectableElement) {
        setHoveredElement(null);
        setCurrentElement(null);
        setSelectionWarning(UNSELECTABLE_MESSAGE);
        return;
      }

      setSelectionWarning(null);
      setCurrentElement(selectableElement);
      const elementInfo = createElementInfo(selectableElement);
      setHoveredElement(elementInfo);
    },
    [isActive, createElementInfo, findSelectableAncestor]
  );

  // Handle element selection
  const handleClick = useCallback(
    (event: MouseEvent) => {
      if (!isActive || !hoveredElement) return;

      event.preventDefault();
      event.stopPropagation();

      onElementSelected(hoveredElement);
    },
    [isActive, hoveredElement, onElementSelected]
  );

  // Handle escape key to cancel and arrow keys for navigation
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (!isActive) return;

      if (event.key === 'Escape') {
        event.preventDefault();
        onCancel();
        return;
      }

      // Navigate up the DOM tree with ArrowUp
      if (event.key === 'ArrowUp' && currentElement) {
        event.preventDefault();

        const selectableParent = findSelectableAncestor(currentElement.parentElement);

        if (selectableParent) {
          setCurrentElement(selectableParent);
          const elementInfo = createElementInfo(selectableParent);
          setHoveredElement(elementInfo);
          setSelectionWarning(null);
        }
      }

      // Navigate down the DOM tree with ArrowDown
      if (event.key === 'ArrowDown' && currentElement) {
        event.preventDefault();

        const selectableChild = findSelectableDescendant(currentElement);

        if (selectableChild) {
          setCurrentElement(selectableChild);
          const elementInfo = createElementInfo(selectableChild);
          setHoveredElement(elementInfo);
          setSelectionWarning(null);
        }
      }

      // Confirm selection with Enter
      if (event.key === 'Enter' && hoveredElement) {
        event.preventDefault();
        onElementSelected(hoveredElement);
      }
    },
    [
      isActive,
      onCancel,
      currentElement,
      hoveredElement,
      createElementInfo,
      onElementSelected,
      findSelectableAncestor,
      findSelectableDescendant,
    ]
  );

  // Set up event listeners
  useEffect(() => {
    if (isActive) {
      setIsVisible(true);
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('click', handleClick, true);
      document.addEventListener('keydown', handleKeyDown);

      // Prevent scrolling while selecting
      document.body.style.overflow = 'hidden';

      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('click', handleClick, true);
        document.removeEventListener('keydown', handleKeyDown);
        document.body.style.overflow = '';
      };
    } else {
      setIsVisible(false);
      setHoveredElement(null);
      setSelectionWarning(null);
    }
  }, [isActive, handleMouseMove, handleClick, handleKeyDown]);

  // When element selector is active, prevent page scrolling
  useEffect(() => {
    if (isActive) {
      // Prevent scrolling
      const preventDefault = (e: Event) => e.preventDefault();

      // Store original overflow
      const originalOverflow = document.body.style.overflow;

      // Disable page scroll
      document.body.style.overflow = 'hidden';

      // Prevent wheel events
      document.addEventListener('wheel', preventDefault, { passive: false });
      document.addEventListener('touchmove', preventDefault, { passive: false });

      return () => {
        // Restore scrolling when selector is closed
        document.body.style.overflow = originalOverflow;
        document.removeEventListener('wheel', preventDefault);
        document.removeEventListener('touchmove', preventDefault);
      };
    }
  }, [isActive]);

  if (!isVisible) return null;

  return (
    <>
      {/* Overlay */}
      <div
        ref={overlayRef}
        id="fart-element-selector-overlay"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          background: 'rgba(0, 0, 0, 0.3)',
          backdropFilter: 'blur(1px)',
          zIndex: 999998,
          cursor: 'crosshair',
          pointerEvents: 'none', // Let events pass through to elements below
        }}
      />

      {/* Element highlight */}
      {hoveredElement && (
        <div
          style={{
            position: 'absolute',
            left: `${hoveredElement.rect.left}px`,
            top: `${hoveredElement.rect.top}px`,
            width: `${hoveredElement.rect.width}px`,
            height: `${hoveredElement.rect.height}px`,
            border: '2px solid #3b82f6',
            background: 'rgba(59, 130, 246, 0.1)',
            pointerEvents: 'none',
            zIndex: 999999,
            transition: 'all 0.1s ease',
          }}
        />
      )}

      {/* Element info tooltip */}
      {hoveredElement && (
        <div
          style={{
            position: 'absolute',
            left: `${hoveredElement.rect.left}px`,
            top: `${hoveredElement.rect.top - 60}px`,
            background: 'rgba(0, 0, 0, 0.9)',
            color: 'white',
            padding: '8px 12px',
            borderRadius: '6px',
            fontSize: '12px',
            fontFamily: 'monospace',
            fontWeight: '500',
            lineHeight: '1.4',
            zIndex: 1000000,
            pointerEvents: 'none',
            maxWidth: '300px',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
            backdropFilter: 'blur(8px)',
          }}
        >
          <div style={{ marginBottom: '4px' }}>
            <strong>{hoveredElement.tagName}</strong>
            {hoveredElement.id && <span style={{ color: '#fbbf24' }}>#{hoveredElement.id}</span>}
            {hoveredElement.className && <span style={{ color: '#a78bfa' }}>.{hoveredElement.className.toString().split(' ')[0]}</span>}
          </div>
          <div style={{ color: '#9ca3af', fontSize: '11px' }}>{hoveredElement.selector}</div>
          {hoveredElement.textContent && (
            <div style={{ color: '#10b981', fontSize: '11px', marginTop: '2px' }}>"{hoveredElement.textContent}"</div>
          )}
        </div>
      )}

      {/* Instructions */}
      <div
        style={{
          position: 'fixed',
          top: '20px',
          left: '50%',
          transform: 'translateX(-50%)',
          background: 'rgba(0, 0, 0, 0.9)',
          color: 'white',
          padding: '12px 20px',
          borderRadius: '8px',
          fontSize: '13px',
          fontWeight: '500',
          zIndex: 1000001,
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
          backdropFilter: 'blur(8px)',
          textAlign: 'center',
          lineHeight: '1.6',
        }}
      >
        <div style={{ marginBottom: '6px' }}>
          🎯 <strong>Click</strong> to select element
        </div>
        <div style={{ fontSize: '12px', color: '#d1d5db' }}>
          <kbd
            style={{
              background: 'rgba(255, 255, 255, 0.2)',
              border: '1px solid rgba(255, 255, 255, 0.3)',
              borderRadius: '4px',
              padding: '2px 6px',
              fontSize: '11px',
              margin: '0 2px',
            }}
          >
            ↑
          </kbd>{' '}
          parent •{' '}
          <kbd
            style={{
              background: 'rgba(255, 255, 255, 0.2)',
              border: '1px solid rgba(255, 255, 255, 0.3)',
              borderRadius: '4px',
              padding: '2px 6px',
              fontSize: '11px',
              margin: '0 2px',
            }}
          >
            ↓
          </kbd>{' '}
          child •{' '}
          <kbd
            style={{
              background: 'rgba(255, 255, 255, 0.2)',
              border: '1px solid rgba(255, 255, 255, 0.3)',
              borderRadius: '4px',
              padding: '2px 6px',
              fontSize: '11px',
              margin: '0 2px',
            }}
          >
            Esc
          </kbd>{' '}
          cancel
        </div>
        {selectionWarning && (
          <div style={{ marginTop: '6px', color: '#f87171', fontSize: '12px', fontWeight: 500 }}>{selectionWarning}</div>
        )}
      </div>
    </>
  );
};

export default ElementSelector;
