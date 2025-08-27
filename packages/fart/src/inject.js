// This is plain JS for browser injection
if (process.env.RECORD_VISUAL === 'true') {
  console.log('🎯 FART (Frontend Action Recording Testkit) injected');

  let recording = false;
  let events = [];
  let recorder;
  let recordingUI = null;

  // Use rrweb for recording
  async function loadRrweb() {
    const { record } = await import('https://cdn.jsdelivr.net/npm/rrweb@latest/dist/record/rrweb-record.min.js');
    return record;
  }

  // Create recording UI
  function createRecordingUI() {
    const ui = document.createElement('div');
    ui.id = 'fart-recording-ui';
    ui.innerHTML = `
      <div style="
        position: fixed;
        bottom: 20px;
        right: 20px;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        padding: 16px;
        border-radius: 16px;
        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        font-size: 14px;
        font-weight: 500;
        z-index: 999999;
        backdrop-filter: blur(10px);
        border: 1px solid rgba(255, 255, 255, 0.1);
        user-select: none;
        transition: all 0.3s ease;
      ">
        <div style="display: flex; align-items: center; gap: 16px;">
          <div style="display: flex; align-items: center; gap: 8px;">
            <div id="fart-status-indicator" style="
              width: 8px;
              height: 8px;
              border-radius: 50%;
              background: #10B981;
              animation: pulse 2s infinite;
            "></div>
            <span id="fart-status-text" style="font-size: 13px; min-width: 100px;">Ready to Record</span>
          </div>
          <button id="fart-record-btn" style="
            width: 48px;
            height: 48px;
            border: none;
            cursor: pointer;
            transition: all 0.2s ease;
            display: flex;
            align-items: center;
            justify-content: center;
            background: #10B981;
            border-radius: 50%;
            box-shadow: 0 4px 12px rgba(16, 185, 129, 0.3);
          " title="Start Recording">
            <div id="fart-record-icon" style="
              width: 20px;
              height: 20px;
              background: white;
              border-radius: 50%;
              transition: all 0.2s ease;
            "></div>
          </button>
        </div>
      </div>
      <style>
        @keyframes pulse {
          0% { opacity: 1; }
          50% { opacity: 0.5; }
          100% { opacity: 1; }
        }
        @keyframes recording-pulse {
          0% { transform: scale(1); }
          50% { transform: scale(1.1); }
          100% { transform: scale(1); }
        }
        #fart-recording-ui:hover {
          transform: translateY(-2px);
          box-shadow: 0 12px 40px rgba(0, 0, 0, 0.4);
        }
        #fart-record-btn:hover {
          transform: scale(1.05);
          box-shadow: 0 6px 16px rgba(16, 185, 129, 0.4);
        }
        #fart-record-btn:active {
          transform: scale(0.95);
        }
        
        /* Recording state styles */
        .recording #fart-record-btn {
          background: #EF4444;
          border-radius: 12px;
          box-shadow: 0 4px 12px rgba(239, 68, 68, 0.4);
          animation: recording-pulse 2s infinite;
        }
        .recording #fart-record-btn:hover {
          background: #DC2626;
          box-shadow: 0 6px 16px rgba(220, 38, 38, 0.5);
        }
        .recording #fart-record-icon {
          width: 16px;
          height: 16px;
          border-radius: 3px;
          background: white;
        }
        .recording #fart-status-indicator {
          background: #EF4444;
          animation: pulse 1s infinite;
        }
      </style>
    `;
    document.body.appendChild(ui);
    return ui;
  }

  // Hide/Show UI (for screenshots)
  function hideUI() {
    if (recordingUI) {
      recordingUI.style.display = 'none';
    }
  }

  function showUI() {
    if (recordingUI) {
      recordingUI.style.display = 'block';
    }
  }

  // Global functions for hiding UI during screenshots
  window.fartHideUI = hideUI;
  window.fartShowUI = showUI;

  // Start recording function
  async function startRecording() {
    recording = true;
    events = [];
    console.log('🎬 Recording started');

    const record = await loadRrweb();
    recorder = record({
      emit(event) {
        events.push(event);
      }
    });

    // Update UI
    const statusText = document.getElementById('fart-status-text');
    const recordBtn = document.getElementById('fart-record-btn');

    statusText.textContent = 'Recording...';
    recordBtn.title = 'Stop Recording';
    recordingUI.classList.add('recording');
  }

  // Stop recording function
  async function stopRecording() {
    recording = false;
    recorder();
    console.log('🛑 Recording stopped');

    // Update UI to show processing
    const statusText = document.getElementById('fart-status-text');
    const recordBtn = document.getElementById('fart-record-btn');

    statusText.textContent = 'Processing...';
    recordBtn.disabled = true;
    recordBtn.title = 'Processing...';
    recordBtn.style.opacity = '0.6';

    // Capture current URL and state
    const data = {
      url: window.location.href,
      events,
      localStorage: JSON.stringify(localStorage),
      cookies: document.cookie,
      testName: `test-${Date.now()}` // Generate unique test name
    };

    try {
      // Send to local server
      const response = await fetch('http://localhost:3001/save-recording', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });

      const result = await response.json();
      console.log('✅ Test generated:', result.file);

      // Show success state
      statusText.textContent = 'Test Saved!';
      setTimeout(() => {
        // Reset UI
        statusText.textContent = 'Ready to Record';
        recordBtn.title = 'Start Recording';
        recordBtn.disabled = false;
        recordBtn.style.opacity = '1';
        recordingUI.classList.remove('recording');
      }, 2000);

    } catch (error) {
      console.error('❌ Error saving:', error);
      statusText.textContent = 'Error! Try Again';
      recordBtn.title = 'Start Recording';
      recordBtn.disabled = false;
      recordBtn.style.opacity = '1';
      recordingUI.classList.remove('recording');
    }

    events = [];
  }

  // Initialize UI when DOM is ready
  function initRecordingUI() {
    recordingUI = createRecordingUI();

    const recordBtn = document.getElementById('fart-record-btn');
    recordBtn.addEventListener('click', async (e) => {
      e.stopPropagation();
      if (!recording) {
        await startRecording();
      } else {
        await stopRecording();
      }
    });

    // Keep keyboard shortcut as backup (Ctrl+Shift+R still works)
    document.addEventListener('keydown', async (e) => {
      if (e.ctrlKey && e.shiftKey && e.key === 'R') {
        e.preventDefault();
        if (!recording) {
          await startRecording();
        } else {
          await stopRecording();
        }
      }
    });
  }

  // Wait for DOM to be ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initRecordingUI);
  } else {
    initRecordingUI();
  }
}
