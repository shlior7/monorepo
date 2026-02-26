'use client';

import React, { useState } from 'react';
import * as Tooltip from '@radix-ui/react-tooltip';

// --- Icons (Redrawn to match reference) ---

const PlayIcon = () => (
  <svg fill="none" viewBox="0 0 19 19" height="24" width="24" xmlns="http://www.w3.org/2000/svg" className="icon">
    <path
      fill="currentColor"
      d="M6.68926 5.30356C6.56568 5.38721 6.39976 5.37561 6.29459 5.26937L3.58782 2.53477C3.46424 2.40992 3.47196 2.20492 3.60862 2.09483C5.2319 0.786982 7.28494 0 9.51866 0C11.7535 0 13.8066 0.787042 15.4308 2.09586C15.5674 2.20596 15.5752 2.41091 15.4516 2.53577L12.7468 5.26931C12.6416 5.37558 12.4757 5.38719 12.3521 5.30353C11.5393 4.75345 10.571 4.42281 9.52066 4.42281C8.47036 4.42281 7.50203 4.75346 6.68926 5.30356ZM16.4926 3.4303C16.6163 3.30527 16.8197 3.31303 16.9288 3.45121C18.2224 5.08933 19.0001 7.15932 19.0001 9.4116C19.0001 11.6671 18.2204 13.7392 16.9238 15.3785C16.8147 15.5165 16.6114 15.5242 16.4877 15.3992L13.7872 12.6701C13.682 12.5638 13.6708 12.3962 13.7538 12.2716C14.3006 11.451 14.6291 10.4727 14.6291 9.4116C14.6291 8.35454 14.3016 7.37925 13.756 6.56083C13.6728 6.43616 13.6841 6.26857 13.7893 6.16224L16.4926 3.4303ZM5.21676 12.6712C5.322 12.5649 5.3333 12.3974 5.2502 12.2727C4.70331 11.4522 4.374 10.4737 4.374 9.41184C4.374 8.35469 4.70232 7.37949 5.24808 6.56106C5.33123 6.43637 5.31996 6.26872 5.2147 6.16241L2.50855 3.4293C2.38482 3.30434 2.18146 3.31213 2.07236 3.45028C0.77864 5.08841 0 7.15845 0 9.41184C0 11.6684 0.78066 13.7406 2.07831 15.3799C2.18749 5.5178 2.39066 15.5255 2.51429 15.4006L5.21676 12.6712ZM12.3323 13.707C12.4559 13.6231 12.6221 13.6346 12.7273 13.741L15.4277 16.4691C15.5513 16.594 15.5435 16.7991 15.4068 16.9091C13.7837 18.215 11.7327 19 9.49998 19C7.2693 19 5.21837 18.2159 3.59619 16.9102C3.45943 16.8001 3.45169 16.595 3.57533 16.4702L6.27769 13.7409C6.38296 13.6346 6.54906 13.6231 6.67267 13.707C7.48459 14.2577 8.45278 14.5883 9.50198 14.5883C10.5522 14.5883 11.5204 14.2578 12.3323 13.707Z"
      clipRule="evenodd"
      fillRule="evenodd"
    />
  </svg>
);

const StopIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="4" y="4" width="16" height="16" rx="2" fill="#FF5555" />
  </svg>
);

const ClockCursorIcon = () => (
  <svg width="24" height="24" viewBox="0 0 1008 1024" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
    <path d="M383.902 926.232c-53.72-12.036-102.722-33.972-147.883-64.486-39.338-26.58-74.026-58.297-103.49-95.642-33.911-42.983-59.181-90.58-75.314-142.836-10.136-32.834-16.528-66.48-18.642-100.9-2.983-48.582 1.369-96.337 13.524-143.544 10.552-40.98 26.919-79.277 48.406-115.66 27.719-46.933 63.242-86.97 105.743-120.75 41.97-33.358 88.512-58.567 139.725-74.86 28.136-8.95 56.768-15.717 86.186-18.655 26.37-2.633 52.798-3.98 79.306-2.128 61.384 4.288 119.698 19.731 174.535 47.875 41.21 21.15 78.32 47.878 111.279 80.513 29.923 29.63 55.186 62.685 75.594 99.48 20.227 36.468 35.057 74.99 44.626 115.613 8.721 37.02 12.299 74.544 11.512 112.451-1.188 57.248-13.466 112.21-35.673 164.961-2.712 6.444-5.772 12.74-8.533 19.165-.98 2.279-2.295 3.068-4.655 2.193-15.922-5.908-31.825-11.867-47.803-17.622-3.588-1.293-4.09-2.83-2.441-6.214 11.92-24.46 21.802-49.714 28.696-76.07 7.011-26.802 11.24-53.998 12.373-81.744 2.042-50.068-5.615-98.568-22.56-145.62-12.085-33.56-28.516-64.918-49.078-94.077-30.27-42.926-68.052-77.905-112.536-105.678-41.596-25.97-86.698-42.721-134.896-51.72-30.01-5.603-60.252-7.48-90.517-5.628-46.87 2.867-92.085 13.553-135.112 32.86-37.082 16.64-70.692 38.516-100.886 65.71-28.156 25.361-52.158 54.11-72.102 86.368-23.625 38.214-40.063 79.209-49.393 123.118-5.872 27.634-8.677 55.588-8.452 83.806.233 29.244 4.185 58.066 11.109 86.47 11.161 45.79 29.684 88.455 56.545 127.13 35.219 50.708 79.577 91.618 133.987 121.381 31.616 17.295 64.815 30.245 99.825 38.743 38.227 9.28 76.936 11.547 116.06 8.828 43.682-3.036 85.14-14.77 125.246-31.844 5.954-2.535 5.942-2.54 7.777 3.606 4.475 14.993 8.893 30.005 13.551 44.942 1.135 3.64.339 5.404-3.22 6.851-38.271 15.56-77.634 26.855-118.767 31.855-30.552 3.714-61.125 4.087-91.725 1.614-20.726-1.675-41.355-4.373-61.927-9.855z" />
    <path d="M728.081 701.785c63.322 23.545 126.277 46.963 189.231 70.38l.206 2.13-81.457 40.74c3.78 4.176 6.985 7.914 10.395 11.455 20.916 21.719 41.896 43.375 62.814 65.092 6.177 6.412 6.187 6.578-.005 12.674-12.346 12.155-24.827 24.173-37.138 36.363-2.885 2.856-4.891 2.882-7.785-.165-23.402-24.643-46.939-49.158-70.467-73.682-1.576-1.643-2.871-3.71-6.114-4.607l-48.65 79.689-76.146-263.857c22.59 7.163 43.478 15.963 65.116 23.788zM486.624 172.8c16.848 3.67 25.581 14.397 25.591 31.244.053 90.152.088 180.304.007 270.455-.004 4.36 1.345 7.414 4.429 10.477 36.05 35.819 71.994 71.744 107.903 107.704 11.604 11.62 13.245 26.662 4.442 38.382-11.056 14.72-30.408 16.29-43.575 3.323-23.504-23.148-46.893-46.414-70.32-69.642-16.327-16.189-32.565-32.469-48.985-48.563-8.08-7.918-11.88-17.261-11.88-28.6-.004-67.816-.203-135.633-.31-203.449-.042-25.662-.053-51.324.012-76.987.015-6.17.473-12.31 3.343-17.997 6.003-11.894 15.748-17.129 29.343-16.348z" />
  </svg>
);

const CameraFocusIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <mask id="cameraMask">
        <rect width="24" height="24" fill="white" />
        {/* Lens ring cutout */}
        <circle cx="12" cy="12.75" r="3.3" fill="black" />
        <circle cx="12" cy="12.75" r="2.5" fill="white" />
        {/* Flash circle cutout */}
        <circle cx="17" cy="9.5" r="0.6" fill="black" />
      </mask>
    </defs>

    {/* Rounded Viewfinder Corners */}
    <path d="M3 8V5.5C3 4.11929 4.11929 3 5.5 3H8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <path d="M16 3h2.5C19.8807 3 21 4.11929 21 5.5V8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <path d="M21 16v2.5c0 1.3807-1.1193 2.5-2.5 2.5H16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <path d="M8 21H5.5C4.11929 21 3 19.8807 3 18.5V16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />

    {/* Camera Body with trapezoid top */}
    <g mask="url(#cameraMask)">
      <path
        d="M6.5 7.5C5.67157 7.5 5 8.17157 5 9V16C5 16.8284 5.67157 17.5 6.5 17.5H17.5C18.3284 17.5 19 16.8284 19 16V9C19 8.17157 18.3284 7.5 17.5 7.5H16L14.5 5.5H9.5L8 7.5H6.5Z"
        fill="currentColor"
      />
    </g>
  </svg>
);

const TextCheckIcon = () => (
  <svg version="1.2" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28" width="24" height="24">
    <defs>
      <mask id="checkMask">
        <rect width="28" height="28" fill="white" />
        <path d="m19.54 22.03l1.99 2 3.98-4.32" stroke="black" strokeWidth="1.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </mask>
    </defs>

    {/* T letter */}
    <path
      fill="currentColor"
      d="m1.73 1.15c-0.41 0-0.74 0.38-0.73 0.83l0.02 1.66c0.01 0.45 0.35 0.82 0.76 0.81l2.97-0.05 0.08 5.79c0.01 0.45 0.35 0.82 0.76 0.81l1.49-0.02c0.41-0.01 0.73-0.39 0.73-0.84l-0.08-5.79 2.98-0.05c0.41 0 0.74-0.38 0.73-0.83l-0.02-1.66c-0.01-0.45-0.34-0.82-0.76-0.81z"
    />

    {/* Line 1 */}
    <path
      fillRule="evenodd"
      fill="currentColor"
      d="m14.03 2.92h10.77c0.66 0 1.2 0.52 1.2 1.16 0 0.65-0.54 1.17-1.2 1.17h-10.77c-0.66 0-1.2-0.52-1.2-1.17 0-0.64 0.54-1.16 1.2-1.16z"
    />

    {/* Line 2 */}
    <path
      fillRule="evenodd"
      fill="currentColor"
      d="m13.85 7.58h9.13c0.57 0 1.02 0.53 1.02 1.17 0 0.64-0.45 1.17-1.02 1.17h-9.13c-0.56 0-1.02-0.53-1.02-1.17 0-0.64 0.46-1.17 1.02-1.17z"
    />

    {/* Line 3 */}
    <path
      fillRule="evenodd"
      fill="currentColor"
      d="m3.32 12.25h17.7c0.54 0 0.98 0.52 0.98 1.17 0 0.64-0.44 1.16-0.98 1.16h-17.7c-0.55 0-0.99-0.52-0.99-1.16 0-0.65 0.44-1.17 0.99-1.17z"
    />

    {/* Line 4 */}
    <path
      fillRule="evenodd"
      fill="currentColor"
      d="m3.5 16.92h11.67c0.64 0 1.16 0.52 1.16 1.16 0 0.65-0.52 1.17-1.16 1.17h-11.67c-0.64 0-1.17-0.52-1.17-1.17 0-0.64 0.53-1.16 1.17-1.16z"
    />

    {/* Line 5 */}
    <path
      fillRule="evenodd"
      fill="currentColor"
      d="m3.5 21.58h11.67c0.64 0 1.16 0.53 1.16 1.17 0 0.64-0.52 1.17-1.16 1.17h-11.67c-0.64 0-1.17-0.53-1.17-1.17 0-0.64 0.53-1.17 1.17-1.17z"
    />

    {/* Circle with checkmark mask - checkmark is transparent */}
    <path
      fillRule="evenodd"
      fill="currentColor"
      mask="url(#checkMask)"
      d="m22.5 27.26c-3.01-0.02-5.43-2.47-5.42-5.48 0.02-3.01 2.47-5.43 5.48-5.41 3.01 0.02 5.43 2.46 5.41 5.47-0.02 3.01-2.46 5.43-5.47 5.42z"
    />
  </svg>
);

export interface RecordingButtonProps {
  recording: boolean;
  disabled?: boolean;
  onClick: () => void;
  onScreenshot?: () => void;
  onWaitFor?: () => void;
  onTextAssertion?: () => void;
}

// --- Styles ---

const styles: {
  container: React.CSSProperties;
  idle: React.CSSProperties;
  recording: React.CSSProperties;
  toolButton: React.CSSProperties;
  stopButtonWrapper: React.CSSProperties;
  divider: React.CSSProperties;
} = {
  container: {
    position: 'fixed',
    bottom: '27.55px',
    right: '27.55px',
    zIndex: 99999,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'all 0.5s cubic-bezier(0.2, 0.8, 0.2, 1)',
  },
  idle: {
    width: '55.1px',
    height: '55.1px',
    borderRadius: '27.55px',
    backgroundColor: '#10b981',
    boxShadow: '0 8px 32px rgba(16, 185, 129, 0.4)',
    cursor: 'pointer',
    overflow: 'hidden',
  },
  recording: {
    width: 'auto',
    height: '55.1px',
    borderRadius: '27.55px',
    backgroundColor: '#252529',
    border: '1px solid rgba(255, 255, 255, 0.08)',
    padding: '0 7.6px',
    boxShadow: '0 20px 50px rgba(0, 0, 0, 0.5)',
    display: 'flex',
    alignItems: 'center',
  },
  toolButton: {
    width: '41.8px',
    height: '41.8px',
    marginRight: '6px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'rgba(255, 255, 255, 0.06)',
    border: '1px solid rgba(255, 255, 255, 0.05)',
    color: '#E4E4E7',
    cursor: 'pointer',
    transition: 'all 0.2s cubic-bezier(0.25, 1, 0.5, 1)',
  },
  stopButtonWrapper: {
    width: '41.8px',
    height: '41.8px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    border: '1px solid rgba(255, 80, 80, 0.1)',
    boxShadow: 'inset 0 0 12px rgba(255, 0, 0, 0.1)',
  },
  divider: {
    width: '1px',
    height: '20.9px',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    margin: '0 10.45px',
  },
};

const RecordingButton: React.FC<RecordingButtonProps> = ({
  recording,
  disabled = false,
  onClick,
  onScreenshot,
  onWaitFor,
  onTextAssertion,
}) => {
  const [isHovered, setIsHovered] = useState(false);

  // Hover Helpers
  const handleToolEnter = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.15)';
    e.currentTarget.style.transform = 'scale(1.05)';
    e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.2)';
    e.currentTarget.style.color = '#FFF';
  };
  const handleToolLeave = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.06)';
    e.currentTarget.style.transform = 'scale(1)';
    e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.05)';
    e.currentTarget.style.color = '#E4E4E7';
  };

  const handleStopEnter = (e: React.MouseEvent<HTMLDivElement>) => {
    e.currentTarget.style.transform = 'scale(1.05)';
    e.currentTarget.style.boxShadow = '0 0 20px rgba(255, 50, 50, 0.3), inset 0 0 12px rgba(255, 0, 0, 0.2)';
    e.currentTarget.style.borderColor = 'rgba(255, 80, 80, 0.4)';
  };
  const handleStopLeave = (e: React.MouseEvent<HTMLDivElement>) => {
    e.currentTarget.style.transform = 'scale(1)';
    e.currentTarget.style.boxShadow = 'inset 0 0 12px rgba(255, 0, 0, 0.1)';
    e.currentTarget.style.borderColor = 'rgba(255, 80, 80, 0.1)';
  };

  const handleStartEnter = () => setIsHovered(true);
  const handleStartLeave = () => setIsHovered(false);

  const containerStyle = {
    ...styles.container,
    ...(recording ? styles.recording : styles.idle),
    ...(disabled ? { filter: 'grayscale(1)', opacity: 0.6, cursor: 'not-allowed' } : {}),
  };

  return (
    <Tooltip.Provider delayDuration={300}>
      <div
        style={containerStyle}
        onMouseEnter={!recording ? handleStartEnter : undefined}
        onMouseLeave={!recording ? handleStartLeave : undefined}
      >
        {/* --- RECORDING STATE --- */}
        {recording && (
          <div style={{ display: 'flex', alignItems: 'center', height: '100%', opacity: 1, animation: 'fadeIn 0.3s ease' }}>
            {/* 1. Wait For (Clock + Cursor) */}
            <Tooltip.Root>
              <Tooltip.Trigger asChild>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onWaitFor?.();
                  }}
                  style={styles.toolButton}
                  onMouseEnter={handleToolEnter}
                  onMouseLeave={handleToolLeave}
                >
                  <ClockCursorIcon />
                </button>
              </Tooltip.Trigger>
              <Tooltip.Portal>
                <Tooltip.Content style={tooltipContentStyle} sideOffset={10} side="top" align="center">
                  Wait for Element
                  <Tooltip.Arrow style={{ fill: '#1a1a1a' }} />
                </Tooltip.Content>
              </Tooltip.Portal>
            </Tooltip.Root>

            {/* 2. Screenshot (Camera + Focus) */}
            <Tooltip.Root>
              <Tooltip.Trigger asChild>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onScreenshot?.();
                  }}
                  style={styles.toolButton}
                  onMouseEnter={handleToolEnter}
                  onMouseLeave={handleToolLeave}
                >
                  <CameraFocusIcon />
                </button>
              </Tooltip.Trigger>
              <Tooltip.Portal>
                <Tooltip.Content style={tooltipContentStyle} sideOffset={10} side="top" align="center">
                  Visual Checkpoint
                  <Tooltip.Arrow style={{ fill: '#1a1a1a' }} />
                </Tooltip.Content>
              </Tooltip.Portal>
            </Tooltip.Root>

            {/* 3. Text Assert (List + Check) */}
            <Tooltip.Root>
              <Tooltip.Trigger asChild>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onTextAssertion?.();
                  }}
                  style={{ ...styles.toolButton, marginRight: '0' }}
                  onMouseEnter={handleToolEnter}
                  onMouseLeave={handleToolLeave}
                >
                  <TextCheckIcon />
                </button>
              </Tooltip.Trigger>
              <Tooltip.Portal>
                <Tooltip.Content style={tooltipContentStyle} sideOffset={10} side="top" align="center">
                  Assert Text
                  <Tooltip.Arrow style={{ fill: '#1a1a1a' }} />
                </Tooltip.Content>
              </Tooltip.Portal>
            </Tooltip.Root>

            {/* Separator */}
            <div style={styles.divider} />

            {/* Stop Recording */}
            <Tooltip.Root>
              <Tooltip.Trigger asChild>
                <div onClick={onClick} style={styles.stopButtonWrapper} onMouseEnter={handleStopEnter} onMouseLeave={handleStopLeave}>
                  <StopIcon />
                </div>
              </Tooltip.Trigger>
              <Tooltip.Portal>
                <Tooltip.Content style={tooltipContentStyle} sideOffset={10} side="top" align="center">
                  Stop Recording
                  <Tooltip.Arrow style={{ fill: '#1a1a1a' }} />
                </Tooltip.Content>
              </Tooltip.Portal>
            </Tooltip.Root>
          </div>
        )}

        {/* --- IDLE STATE --- */}
        {!recording && (
          <div
            onClick={!disabled ? onClick : undefined}
            style={{
              width: '100%',
              height: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <PlayIcon />
          </div>
        )}
      </div>

      <style
        dangerouslySetInnerHTML={{
          __html: `
        @keyframes fadeIn {
          from { opacity: 0; transform: translateX(5px); }
          to { opacity: 1; transform: translateX(0); }
        }
      `,
        }}
      />
    </Tooltip.Provider>
  );
};

const tooltipContentStyle: React.CSSProperties = {
  backgroundColor: '#1a1a1a',
  color: 'white',
  padding: '5.7px 8.55px',
  borderRadius: '3.8px',
  fontSize: '9.5px',
  fontWeight: 600,
  boxShadow: '0 4px 15px rgba(0,0,0,0.4)',
  border: '1px solid rgba(255,255,255,0.1)',
  animation: 'fadeIn 0.2s ease',
  userSelect: 'none',
  zIndex: 100000,
};

export default RecordingButton;
