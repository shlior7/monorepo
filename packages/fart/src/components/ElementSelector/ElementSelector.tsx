'use client';

import React, { useEffect, useState, useCallback, useRef } from 'react';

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

const ElementSelector: React.FC<ElementSelectorProps> = ({ isActive, onElementSelected, onCancel }) => {
  const [hoveredElement, setHoveredElement] = useState<SelectedElement | null>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  // Generate a unique selector for an element using enhanced logic
  const generateSelector = useCallback((element: HTMLElement): string => {
    // Priority order: id > data-testid > data-hook > unique class > text content > nth-child path

    // 1. ID selector (highest priority)
    if (element.id) {
      return `#${element.id}`;
    }

    // 2. data-testid attribute
    const testId = element.getAttribute('data-testid');
    if (testId) {
      return `[data-testid="${testId}"]`;
    }

    // 3. data-hook attribute
    const dataHook = element.getAttribute('data-hook');
    if (dataHook) {
      return `[data-hook="${dataHook}"]`;
    }

    // 4. Try to find a unique class
    if (element.className) {
      const classes = element.className.split(' ').filter((cls) => cls.trim());
      for (const cls of classes) {
        const elementsWithClass = document.querySelectorAll(`.${cls}`);
        if (elementsWithClass.length === 1) {
          return `.${cls}`;
        }
      }
    }

    // 5. Text content for interactive elements
    const textContent = element.textContent?.trim();
    if (textContent && textContent.length > 0 && textContent.length < 50) {
      const interactiveElements = ['button', 'a', 'span', 'div', 'label'];
      if (interactiveElements.includes(element.tagName.toLowerCase())) {
        // Check if text selector would be unique
        try {
          const elementsWithSameTag = document.querySelectorAll(element.tagName.toLowerCase());
          const matchingElements = Array.from(elementsWithSameTag).filter((el) => el.textContent?.trim() === textContent);
          if (matchingElements.length === 1) {
            return `text="${textContent.replace(/"/g, '\\"')}"`;
          }
        } catch (error) {
          // Fallback if selector is invalid
        }
      }
    }

    // 6. Attribute-based selectors
    const attributes = ['aria-label', 'title', 'placeholder', 'alt', 'role'];
    for (const attr of attributes) {
      const value = element.getAttribute(attr);
      if (value && value.trim()) {
        const attrSelector = `[${attr}="${value.replace(/"/g, '\\"')}"]`;
        try {
          const elementsWithAttr = document.querySelectorAll(attrSelector);
          if (elementsWithAttr.length === 1) {
            return attrSelector;
          }
        } catch (error) {
          // Continue to next attribute
        }
      }
    }

    // 7. Generate path-based selector as fallback
    const path: string[] = [];
    let currentElement: HTMLElement | null = element;

    while (currentElement && currentElement !== document.body) {
      let selector = currentElement.tagName.toLowerCase();

      if (currentElement.id) {
        selector += `#${currentElement.id}`;
        path.unshift(selector);
        break;
      }

      const parent: HTMLElement | null = currentElement.parentElement;
      if (parent) {
        const siblings = Array.from(parent.children).filter((child: Element) => child.tagName === currentElement!.tagName);

        if (siblings.length > 1) {
          const index = siblings.indexOf(currentElement) + 1;
          selector += `:nth-child(${index})`;
        }
      }

      path.unshift(selector);
      currentElement = parent;
    }

    return path.join(' > ');
  }, []);

  // Create element info from DOM element
  const createElementInfo = useCallback(
    (element: HTMLElement): SelectedElement => {
      const rect = element.getBoundingClientRect();
      const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
      const scrollLeft = window.pageXOffset || document.documentElement.scrollLeft;

      return {
        element,
        selector: generateSelector(element),
        tagName: element.tagName.toLowerCase(),
        id: element.id || undefined,
        className: element.className || undefined,
        textContent: element.textContent?.trim().slice(0, 50) || undefined,
        rect: new DOMRect(rect.left + scrollLeft, rect.top + scrollTop, rect.width, rect.height),
      };
    },
    [generateSelector]
  );

  // Handle mouse move to highlight elements
  const handleMouseMove = useCallback(
    (event: MouseEvent) => {
      if (!isActive) return;

      const target = event.target as HTMLElement;

      // Skip our own overlay elements and FART UI
      if (
        !target ||
        target.closest('#fart-element-selector-overlay') ||
        target.closest('#fart-recorder-container') ||
        target.id === 'fart-recorder' ||
        target.id === 'fart-screenshot'
      ) {
        setHoveredElement(null);
        return;
      }

      const elementInfo = createElementInfo(target);
      setHoveredElement(elementInfo);
    },
    [isActive, createElementInfo]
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

  // Handle escape key to cancel
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (!isActive) return;

      if (event.key === 'Escape') {
        event.preventDefault();
        onCancel();
      }
    },
    [isActive, onCancel]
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
    }
  }, [isActive, handleMouseMove, handleClick, handleKeyDown]);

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
            {hoveredElement.className && <span style={{ color: '#a78bfa' }}>.{hoveredElement.className.split(' ')[0]}</span>}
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
          fontSize: '14px',
          fontWeight: '500',
          zIndex: 1000001,
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
          backdropFilter: 'blur(8px)',
          textAlign: 'center',
        }}
      >
        🎯 Click on an element to select it for screenshot • Press <kbd>Escape</kbd> to cancel
        <style jsx>{`
          kbd {
            background: rgba(255, 255, 255, 0.2);
            border: 1px solid rgba(255, 255, 255, 0.3);
            border-radius: 4px;
            padding: 2px 6px;
            font-size: 12px;
            margin: 0 2px;
          }
        `}</style>
      </div>
    </>
  );
};

export default ElementSelector;
