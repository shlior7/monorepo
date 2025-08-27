'use client';

import React from 'react';
import * as Tooltip from '@radix-ui/react-tooltip';

export interface RecordingButtonProps {
  recording: boolean;
  disabled: boolean;
  onClick: () => void;
  onScreenshot?: () => void;
}

const RecordIcon: React.FC = () => (
  <svg fill="none" viewBox="0 0 19 19" height="19" width="19" xmlns="http://www.w3.org/2000/svg" className="icon">
    <path
      fill="currentColor"
      d="M6.68926 5.30356C6.56568 5.38721 6.39976 5.37561 6.29459 5.26937L3.58782 2.53477C3.46424 2.40992 3.47196 2.20492 3.60862 2.09483C5.2319 0.786982 7.28494 0 9.51866 0C11.7535 0 13.8066 0.787042 15.4308 2.09586C15.5674 2.20596 15.5752 2.41091 15.4516 2.53577L12.7468 5.26931C12.6416 5.37558 12.4757 5.38719 12.3521 5.30353C11.5393 4.75345 10.571 4.42281 9.52066 4.42281C8.47036 4.42281 7.50203 4.75346 6.68926 5.30356ZM16.4926 3.4303C16.6163 3.30527 16.8197 3.31303 16.9288 3.45121C18.2224 5.08933 19.0001 7.15932 19.0001 9.4116C19.0001 11.6671 18.2204 13.7392 16.9238 15.3785C16.8147 15.5165 16.6114 15.5242 16.4877 15.3992L13.7872 12.6701C13.682 12.5638 13.6708 12.3962 13.7538 12.2716C14.3006 11.451 14.6291 10.4727 14.6291 9.4116C14.6291 8.35454 14.3016 7.37925 13.756 6.56083C13.6728 6.43616 13.6841 6.26857 13.7893 6.16224L16.4926 3.4303ZM5.21676 12.6712C5.322 12.5649 5.3333 12.3974 5.2502 12.2727C4.70331 11.4522 4.374 10.4737 4.374 9.41184C4.374 8.35469 4.70232 7.37949 5.24808 6.56106C5.33123 6.43637 5.31996 6.26872 5.2147 6.16241L2.50855 3.4293C2.38482 3.30434 2.18146 3.31213 2.07236 3.45028C0.77864 5.08841 0 7.15845 0 9.41184C0 11.6684 0.78066 13.7406 2.07831 15.3799C2.18749 5.5178 2.39066 15.5255 2.51429 15.4006L5.21676 12.6712ZM12.3323 13.707C12.4559 13.6231 12.6221 13.6346 12.7273 13.741L15.4277 16.4691C15.5513 16.594 15.5435 16.7991 15.4068 16.9091C13.7837 18.215 11.7327 19 9.49998 19C7.2693 19 5.21837 18.2159 3.59619 16.9102C3.45943 16.8001 3.45169 16.595 3.57533 16.4702L6.27769 13.7409C6.38296 13.6346 6.54906 13.6231 6.67267 13.707C7.48459 14.2577 8.45278 14.5883 9.50198 14.5883C10.5522 14.5883 11.5204 14.2578 12.3323 13.707Z"
      clipRule="evenodd"
      fillRule="evenodd"
    />
  </svg>
);

const RecordingIcon: React.FC = () => (
  <svg fill="none" viewBox="0 0 24 24" height="24" width="24" xmlns="http://www.w3.org/2000/svg" className="icon">
    <circle fill="#E53E3E" r="4" cy="12" cx="12" />
    <circle stroke="#E53E3E" strokeWidth="1" fill="none" r="7.5" cy="12" cx="12" />
    <circle stroke="#E53E3E" strokeWidth="1" fill="none" r="11.5" cy="12" cx="12" opacity="0.3" />
  </svg>
);

const ScreenshotIcon: React.FC = () => (
  <svg fill="none" viewBox="0 0 24 24" height="16" width="16" xmlns="http://www.w3.org/2000/svg" className="icon">
    <path
      fill="currentColor"
      d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <rect x="3" y="3" width="18" height="18" rx="2" ry="2" fill="none" stroke="currentColor" strokeWidth="2" />
    <circle cx="8.5" cy="8.5" r="1.5" fill="currentColor" />
    <path d="M21 15l-5-5L5 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// Inline styles to avoid all CSS import issues
const styles = {
  button: {
    position: 'fixed' as const,
    bottom: '20px',
    right: '20px',
    width: '56px',
    height: '56px',
    borderRadius: '50%',
    border: 'none',
    cursor: 'pointer',
    zIndex: 999999,
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    boxShadow: '0 4px 16px rgba(0, 0, 0, 0.15)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    outline: 'none',
    userSelect: 'none' as const,
  },
  ready: {
    background: 'linear-gradient(135deg, #10b981, #059669)',
    color: 'white',
  },
  recording: {
    background: 'linear-gradient(135deg, #ef4444, #dc2626)',
    color: 'white',
    animation: 'fart-recording-pulse 2s infinite',
  },
  disabled: {
    background: 'linear-gradient(135deg, #6b7280, #4b5563)',
    color: '#9ca3af',
    cursor: 'not-allowed',
    animation: 'none',
  },
  icon: {
    width: '20px',
    height: '20px',
    transition: 'all 0.3s ease',
  },
  iconRecording: {
    width: '24px',
    height: '24px',
  },
  screenshotButton: {
    position: 'absolute' as const,
    top: '-8px',
    right: '-8px',
    width: '32px',
    height: '32px',
    borderRadius: '50%',
    border: 'none',
    cursor: 'pointer',
    zIndex: 1000000,
    transition: 'all 0.2s ease',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    outline: 'none',
    userSelect: 'none' as const,
    background: 'linear-gradient(135deg, #3b82f6, #1d4ed8)',
    color: 'white',
  },
};

const RecordingButton: React.FC<RecordingButtonProps> = ({ recording, disabled, onClick, onScreenshot }) => {
  const getTooltip = () => {
    if (disabled) return 'Processing...';
    return recording ? 'Stop recording' : 'Start recording';
  };

  const getScreenshotTooltip = () => 'Take screenshot checkpoint';

  // Combine styles based on state
  const buttonStyle = {
    ...styles.button,
    position: 'fixed' as const, // Fixed position to stay on right side
    ...(disabled ? styles.disabled : recording ? styles.recording : styles.ready),
  };

  const iconStyle = {
    ...styles.icon,
    ...(recording && !disabled ? styles.iconRecording : {}),
  };

  return (
    <>
      <Tooltip.Provider>
        {/* Container with fixed positioning */}
        <div
          style={{
            position: 'fixed',
            bottom: '20px',
            right: '20px',
            zIndex: 999999,
          }}
          id="fart-recorder-container"
        >
          <Tooltip.Root>
            <Tooltip.Trigger asChild>
              <button
                id="fart-recorder"
                style={{
                  ...buttonStyle,
                  position: 'relative', // Relative within the fixed container
                  bottom: 'auto',
                  right: 'auto',
                }}
                onClick={onClick}
                disabled={disabled}
                aria-label={getTooltip()}
                onMouseEnter={(e) => {
                  if (!disabled) {
                    e.currentTarget.style.transform = 'scale(1.1)';
                    e.currentTarget.style.boxShadow = recording ? '0 8px 32px rgba(239, 68, 68, 0.4)' : '0 8px 24px rgba(0, 0, 0, 0.25)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!disabled) {
                    e.currentTarget.style.transform = 'scale(1)';
                    e.currentTarget.style.boxShadow = '0 4px 16px rgba(0, 0, 0, 0.15)';
                  }
                }}
                onMouseDown={(e) => {
                  if (!disabled) {
                    e.currentTarget.style.transform = 'scale(0.95)';
                  }
                }}
                onMouseUp={(e) => {
                  if (!disabled) {
                    e.currentTarget.style.transform = 'scale(1.1)';
                  }
                }}
              >
                {recording ? <RecordingIcon /> : <RecordIcon />}
              </button>
            </Tooltip.Trigger>
            <Tooltip.Portal>
              <Tooltip.Content
                className="fart-tooltip-content"
                sideOffset={5}
                style={{
                  background: 'rgba(0, 0, 0, 0.9)',
                  color: 'white',
                  padding: '8px 12px',
                  borderRadius: '6px',
                  fontSize: '12px',
                  fontWeight: '500',
                  lineHeight: '1.2',
                  boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
                  backdropFilter: 'blur(8px)',
                  zIndex: 1000000,
                  userSelect: 'none',
                  animation: 'fadeIn 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              >
                {getTooltip()}
                <Tooltip.Arrow style={{ fill: 'rgba(0, 0, 0, 0.9)' }} />
              </Tooltip.Content>
            </Tooltip.Portal>
          </Tooltip.Root>

          {/* Screenshot button - positioned within the fixed container */}
          {recording && !disabled && onScreenshot && (
            <Tooltip.Root>
              <Tooltip.Trigger asChild>
                <button
                  id="fart-screenshot"
                  style={styles.screenshotButton}
                  onClick={(e) => {
                    e.stopPropagation(); // Prevent triggering the parent button
                    onScreenshot();
                  }}
                  aria-label={getScreenshotTooltip()}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'scale(1.1)';
                    e.currentTarget.style.boxShadow = '0 4px 12px rgba(59, 130, 246, 0.4)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'scale(1)';
                    e.currentTarget.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.15)';
                  }}
                  onMouseDown={(e) => {
                    e.currentTarget.style.transform = 'scale(0.9)';
                  }}
                  onMouseUp={(e) => {
                    e.currentTarget.style.transform = 'scale(1.1)';
                  }}
                >
                  <ScreenshotIcon />
                </button>
              </Tooltip.Trigger>
              <Tooltip.Portal>
                <Tooltip.Content
                  className="fart-tooltip-content"
                  sideOffset={5}
                  style={{
                    background: 'rgba(0, 0, 0, 0.9)',
                    color: 'white',
                    padding: '8px 12px',
                    borderRadius: '6px',
                    fontSize: '12px',
                    fontWeight: '500',
                    lineHeight: '1.2',
                    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
                    backdropFilter: 'blur(8px)',
                    zIndex: 1000000,
                    userSelect: 'none',
                    animation: 'fadeIn 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                >
                  {getScreenshotTooltip()}
                  <Tooltip.Arrow style={{ fill: 'rgba(0, 0, 0, 0.9)' }} />
                </Tooltip.Content>
              </Tooltip.Portal>
            </Tooltip.Root>
          )}
        </div>
      </Tooltip.Provider>

      {/* Add keyframes via global style injection - only once */}
      <style
        dangerouslySetInnerHTML={{
          __html: `
          @keyframes fart-recording-pulse {
            0% { transform: scale(1); box-shadow: 0 4px 16px rgba(239, 68, 68, 0.3); }
            50% { transform: scale(1.05); box-shadow: 0 8px 32px rgba(239, 68, 68, 0.5); }
            100% { transform: scale(1); box-shadow: 0 4px 16px rgba(239, 68, 68, 0.3); }
          }
          @keyframes fadeIn {
            from { opacity: 0; transform: scale(0.95); }
            to { opacity: 1; transform: scale(1); }
          }
          @media (max-width: 768px) {
            #fart-recorder { bottom: 16px !important; right: 16px !important; width: 48px !important; height: 48px !important; }
            #fart-recorder .icon { width: 18px !important; height: 18px !important; }
          }
        `,
        }}
      />
    </>
  );
};

export default RecordingButton;
