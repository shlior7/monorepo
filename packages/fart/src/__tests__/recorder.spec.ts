// Internal tests for recorder event detection
import { EventType, IncrementalSource, MouseInteractions } from 'rrweb';

// Mock event data structures for testing
const mockEvents = {
  // Click event on a button
  buttonClick: {
    type: EventType.IncrementalSnapshot,
    data: {
      source: IncrementalSource.MouseInteraction,
      type: MouseInteractions.Click,
      id: 123,
      x: 100,
      y: 200,
    },
    timestamp: Date.now(),
  },

  // Click event on a select element
  selectClick: {
    type: EventType.IncrementalSnapshot,
    data: {
      source: IncrementalSource.MouseInteraction,
      type: MouseInteractions.Click,
      id: 456, // This will be a select element ID
      x: 150,
      y: 250,
    },
    timestamp: Date.now(),
  },

  // Input event for select change
  selectInput: {
    type: EventType.IncrementalSnapshot,
    data: {
      source: IncrementalSource.Input,
      text: '2', // Selected value
      value: '2',
      id: 456, // Same select element ID
      isChecked: false,
    },
    timestamp: Date.now(),
  },

  // Input event for text input
  textInput: {
    type: EventType.IncrementalSnapshot,
    data: {
      source: IncrementalSource.Input,
      text: 'Hello World',
      value: 'Hello World',
      id: 789,
      isChecked: false,
    },
    timestamp: Date.now(),
  },

  // Checkbox input event
  checkboxInput: {
    type: EventType.IncrementalSnapshot,
    data: {
      source: IncrementalSource.Input,
      text: '',
      value: 'on',
      id: 999,
      isChecked: true,
    },
    timestamp: Date.now(),
  },

  // DOM snapshot with element info
  domSnapshot: {
    type: EventType.FullSnapshot,
    data: {
      node: {
        type: 1, // Element node
        tagName: 'html',
        attributes: {},
        childNodes: [
          {
            type: 1,
            tagName: 'body',
            attributes: {},
            childNodes: [
              {
                id: 123,
                type: 1,
                tagName: 'button',
                attributes: {
                  id: 'button-1',
                  type: 'button',
                },
              },
              {
                id: 456,
                type: 1,
                tagName: 'select',
                attributes: {
                  id: 'select-1',
                },
              },
              {
                id: 789,
                type: 1,
                tagName: 'input',
                attributes: {
                  id: 'text-input-1',
                  type: 'text',
                },
              },
              {
                id: 999,
                type: 1,
                tagName: 'input',
                attributes: {
                  id: 'checkbox-1',
                  type: 'checkbox',
                },
              },
            ],
          },
        ],
      },
    },
    timestamp: Date.now(),
  },
};

// Test function to debug event detection
export function debugEventDetection() {
  console.log('\n🧪 Testing Event Detection Logic\n');

  const allEvents = [
    mockEvents.domSnapshot,
    mockEvents.buttonClick,
    mockEvents.selectClick,
    mockEvents.selectInput,
    mockEvents.textInput,
    mockEvents.checkboxInput,
  ];

  console.log('📋 Mock Events Created:');
  console.log('- Button click event');
  console.log('- Select click event');
  console.log('- Select input event');
  console.log('- Text input event');
  console.log('- Checkbox input event');
  console.log('- DOM snapshot\n');

  // Test each event type
  console.log('🔍 Event Detection Results:\n');

  // Button click
  console.log('1. Button Click Event:');
  console.log('   Type:', mockEvents.buttonClick.type === EventType.IncrementalSnapshot ? 'IncrementalSnapshot' : 'Other');
  console.log('   Source:', mockEvents.buttonClick.data.source === IncrementalSource.MouseInteraction ? 'MouseInteraction' : 'Other');
  console.log('   Mouse Type:', mockEvents.buttonClick.data.type === MouseInteractions.Click ? 'Click' : 'Other');
  console.log('   Should generate: Click action\n');

  // Select click
  console.log('2. Select Click Event:');
  console.log('   Type:', mockEvents.selectClick.type === EventType.IncrementalSnapshot ? 'IncrementalSnapshot' : 'Other');
  console.log('   Source:', mockEvents.selectClick.data.source === IncrementalSource.MouseInteraction ? 'MouseInteraction' : 'Other');
  console.log('   Mouse Type:', mockEvents.selectClick.data.type === MouseInteractions.Click ? 'Click' : 'Other');
  console.log('   Should generate: Click action (WRONG - this is the issue!)\n');

  // Select input
  console.log('3. Select Input Event:');
  console.log('   Type:', mockEvents.selectInput.type === EventType.IncrementalSnapshot ? 'IncrementalSnapshot' : 'Other');
  console.log('   Source:', mockEvents.selectInput.data.source === IncrementalSource.Input ? 'Input' : 'Other');
  console.log('   Value:', mockEvents.selectInput.data.value);
  console.log('   Should generate: SelectOption action\n');

  // Text input
  console.log('4. Text Input Event:');
  console.log('   Type:', mockEvents.textInput.type === EventType.IncrementalSnapshot ? 'IncrementalSnapshot' : 'Other');
  console.log('   Source:', mockEvents.textInput.data.source === IncrementalSource.Input ? 'Input' : 'Other');
  console.log('   Value:', mockEvents.textInput.data.value);
  console.log('   Should generate: Fill action\n');

  console.log('🎯 The Issue:');
  console.log('- Select clicks are being treated as mouse clicks');
  console.log('- We need to look for the corresponding Input event');
  console.log('- Element type should determine the action, not just the event type\n');

  return { mockEvents, allEvents };
}

// Test the current logic
export function testCurrentLogic(mockEvents: any, allEvents: any[]) {
  console.log('🧪 Testing Current Logic:\n');

  // Simulate current event processing loop
  let actions = '';
  let actionCount = 0;

  allEvents.forEach((event) => {
    // Mouse interactions (with new skip logic)
    if (event.type === EventType.IncrementalSnapshot && event.data.source === IncrementalSource.MouseInteraction) {
      if (event.data.type === MouseInteractions.Click) {
        const elementInfo = findElementInMockSnapshot(mockEvents.domSnapshot.data.node, event.data.id);
        console.log(`   Processing click event (ID: ${event.data.id})`);
        console.log(`   Element found: ${elementInfo?.tagName || 'unknown'}`);
        console.log(`   Element ID: ${elementInfo?.attributes?.id || 'none'}`);

        // Test the skip logic
        const shouldSkip = shouldSkipClickForFormElement(elementInfo, allEvents, event);

        if (shouldSkip) {
          console.log(`   ⏭️ SKIPPED: Click on ${elementInfo?.tagName} will be handled by input event`);
          console.log(`   ✅ Fixed: No longer treating select clicks as regular clicks!\n`);
        } else {
          actionCount++;
          console.log(`   ✅ Processed: Regular click action ${actionCount}\n`);
        }
      }
    }

    // Input/Form interactions
    else if (event.type === EventType.IncrementalSnapshot && event.data.source === IncrementalSource.Input) {
      actionCount++;
      console.log(`   Processing input event ${actionCount} (ID: ${event.data.id})`);

      const elementInfo = findElementInMockSnapshot(mockEvents.domSnapshot.data.node, event.data.id);
      console.log(`   Element found: ${elementInfo?.tagName || 'unknown'}`);
      console.log(`   Element type: ${elementInfo?.attributes?.type || 'none'}`);
      console.log(`   Input value: ${event.data.value}`);

      if (elementInfo?.tagName === 'select') {
        console.log(`   ✅ Correct: Should generate selectOption action`);
      } else if (elementInfo?.attributes?.type === 'checkbox') {
        console.log(`   ✅ Correct: Should generate checkbox action`);
      } else {
        console.log(`   ✅ Correct: Should generate fill action`);
      }
      console.log('');
    }
  });

  console.log(`🎯 Final Result: ${actionCount} actions will be generated (should be 4, not 6)`);
}

// Helper function to test the skip logic (imported from recorder.ts logic)
function shouldSkipClickForFormElement(elementInfo: any, allEvents: any[], clickEvent: any): boolean {
  // Form elements that should use input events instead of clicks
  const formElements = ['select', 'input', 'textarea'];

  if (!formElements.includes(elementInfo?.tagName?.toLowerCase())) {
    return false; // Not a form element, don't skip the click
  }

  // For select elements, always skip the click if there's a corresponding input event
  if (elementInfo?.tagName?.toLowerCase() === 'select') {
    // Check if there's a corresponding input event for this element
    const hasInputEvent = allEvents.some(
      (event: any) =>
        event.type === EventType.IncrementalSnapshot &&
        event.data.source === IncrementalSource.Input &&
        event.data.id === clickEvent.data.id
    );

    return hasInputEvent;
  }

  return false; // For now, only handle select elements
}

// Helper to find element in mock snapshot
function findElementInMockSnapshot(node: any, targetId: number): any | null {
  if (node.id === targetId) {
    return node;
  }

  if (node.childNodes) {
    for (const child of node.childNodes) {
      const found = findElementInMockSnapshot(child, targetId);
      if (found) return found;
    }
  }

  return null;
}

// Run the tests when this file is executed
if (require.main === module) {
  const { mockEvents, allEvents } = debugEventDetection();
  testCurrentLogic(mockEvents, allEvents);
}
