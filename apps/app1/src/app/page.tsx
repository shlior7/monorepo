'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter();
  const [clickCount, setClickCount] = useState(0);
  const [labelColor, setLabelColor] = useState('#333');
  const [textInput, setTextInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [numberInput, setNumberInput] = useState('');
  const [textareaInput, setTextareaInput] = useState('');
  const [isChecked, setIsChecked] = useState(false);
  const [radioValue, setRadioValue] = useState('option1');
  const [selectedOption, setSelectedOption] = useState('1');
  const [uploadedFiles, setUploadedFiles] = useState<string[]>([]);

  const handleButtonClick = () => {
    setClickCount((prev) => prev - 1);
  };

  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    setSelectedOption(value);
    const colorMap: { [key: string]: string } = {
      '1': '#333',
      '2': '#0070f3',
      '3': '#e63946',
      '4': '#2a9d8f',
      '5': '#f4a261',
      '6': '#ffb703',
      '7': '#6a4c93',
    };
    setLabelColor(colorMap[value] || '#333');
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      console.log(process.env);
    }
  }, []);

  return (
    <main
      style={{
        minHeight: '100vh',
        padding: '2rem',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: 'Arial, sans-serif',
      }}
    >
      <h1 style={{ marginBottom: '2rem', color: '#333' }}>Welcome to App1</h1>

      {/* Navigation to Form Page */}
      <div
        style={{
          marginBottom: '2rem',
          padding: '1.5rem',
          backgroundColor: '#e3f2fd',
          borderRadius: '8px',
          border: '2px solid #2196f3',
          textAlign: 'center',
        }}
      >
        <h2 style={{ marginTop: 0, marginBottom: '1rem', color: '#1976d2' }}>Test Multi-Page Form Flow</h2>
        <p style={{ marginBottom: '1rem', color: '#555' }}>Try out our form with loading states, modals, and data transformation!</p>
        <button
          id="go-to-form-button"
          onClick={() => router.push('/form')}
          style={{
            padding: '1rem 2rem',
            fontSize: '1.1rem',
            fontWeight: 'bold',
            backgroundColor: '#2196f3',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer',
            transition: 'background-color 0.2s',
          }}
          onMouseOver={(e) => {
            e.currentTarget.style.backgroundColor = '#1976d2';
          }}
          onMouseOut={(e) => {
            e.currentTarget.style.backgroundColor = '#2196f3';
          }}
        >
          Go to Form →
        </button>
      </div>

      {/* Label */}
      <div
        style={{
          marginBottom: '2rem',
          padding: '1rem',
          backgroundColor: '#f0f8ff',
          borderRadius: '8px',
          border: '2px solid #87ceeb',
        }}
      >
        <label style={{ fontSize: '1.2rem', color: labelColor }}>Button clicked: {clickCount} times</label>
      </div>

      {/* Button */}
      <button
        onClick={handleButtonClick}
        id="button-1"
        style={{
          padding: '1rem 2rem',
          fontSize: '1.1rem',
          backgroundColor: '#0070f3',
          color: 'white',
          border: 'none',
          borderRadius: '8px',
          cursor: 'pointer',
          transition: 'background-color 0.2s',
        }}
        onMouseOver={(e) => {
          e.currentTarget.style.backgroundColor = '#0051a5';
        }}
        onMouseOut={(e) => {
          e.currentTarget.style.backgroundColor = '#0070f3';
        }}
      >
        Click me!
      </button>

      {/* Select Dropdown */}
      <div style={{ margin: '1rem 0' }}>
        <label htmlFor="select-1" style={{ display: 'block', marginBottom: '0.5rem', color: labelColor }}>
          Choose an option:
        </label>
        <select
          id="select-1"
          value={selectedOption}
          onChange={handleSelectChange}
          style={{
            padding: '0.5rem',
            fontSize: '1rem',
            borderRadius: '4px',
            border: '1px solid #ccc',
          }}
        >
          <option value="1">Option 1</option>
          <option value="2">Option 2</option>
          <option value="3">Option 3</option>
          <option value="4">Option 4</option>
          <option value="5">Option 5</option>
          <option value="6">Option 6</option>
          <option value="7">Option 7</option>
        </select>
      </div>

      {/* Text Input */}
      <div style={{ margin: '1rem 0' }}>
        <label htmlFor="text-input-1" style={{ display: 'block', marginBottom: '0.5rem', color: '#333' }}>
          Text Input:
        </label>
        <input
          id="text-input-1"
          type="text"
          value={textInput}
          onChange={(e) => setTextInput(e.target.value)}
          placeholder="Enter some text..."
          style={{
            padding: '0.5rem',
            fontSize: '1rem',
            borderRadius: '4px',
            border: '1px solid #ccc',
            width: '200px',
          }}
        />
      </div>

      {/* Email Input */}
      <div style={{ margin: '1rem 0' }}>
        <label htmlFor="email-input-1" style={{ display: 'block', marginBottom: '0.5rem', color: '#333' }}>
          Email Input:
        </label>
        <input
          id="email-input-1"
          type="email"
          value={emailInput}
          onChange={(e) => setEmailInput(e.target.value)}
          placeholder="Enter your email..."
          style={{
            padding: '0.5rem',
            fontSize: '1rem',
            borderRadius: '4px',
            border: '1px solid #ccc',
            width: '200px',
          }}
        />
      </div>

      {/* Number Input */}
      <div style={{ margin: '1rem 0' }}>
        <label htmlFor="number-input-1" style={{ display: 'block', marginBottom: '0.5rem', color: '#333' }}>
          Number Input:
        </label>
        <input
          id="number-input-1"
          type="number"
          value={numberInput}
          onChange={(e) => setNumberInput(e.target.value)}
          placeholder="Enter a number..."
          min="0"
          max="100"
          style={{
            padding: '0.5rem',
            fontSize: '1rem',
            borderRadius: '4px',
            border: '1px solid #ccc',
            width: '200px',
          }}
        />
      </div>

      {/* Textarea */}
      <div style={{ margin: '1rem 0' }}>
        <label htmlFor="textarea-1" style={{ display: 'block', marginBottom: '0.5rem', color: '#333' }}>
          Textarea:
        </label>
        <textarea
          id="textarea-1"
          value={textareaInput}
          onChange={(e) => setTextareaInput(e.target.value)}
          placeholder="Enter multiple lines of text..."
          rows={3}
          style={{
            padding: '0.5rem',
            fontSize: '1rem',
            borderRadius: '4px',
            border: '1px solid #ccc',
            width: '200px',
            resize: 'vertical',
          }}
        />
      </div>

      {/* Checkbox */}
      <div style={{ margin: '1rem 0', display: 'flex', alignItems: 'center' }}>
        <input
          id="checkbox-1"
          type="checkbox"
          checked={isChecked}
          onChange={(e) => setIsChecked(e.target.checked)}
          style={{ marginRight: '0.5rem' }}
        />
        <label htmlFor="checkbox-1" style={{ color: '#333' }}>
          Check me! ({isChecked ? 'Checked' : 'Unchecked'})
        </label>
      </div>

      {/* File Upload */}
      <div style={{ margin: '1rem 0' }}>
        <label htmlFor="file-upload-1" style={{ display: 'block', marginBottom: '0.5rem', color: '#333' }}>
          File Upload:
        </label>
        <input
          id="file-upload-1"
          type="file"
          multiple
          onChange={(e) => {
            const files = Array.from(e.target.files || []);
            setUploadedFiles(files.map((f) => f.name));
          }}
          style={{
            padding: '0.5rem',
            fontSize: '1rem',
            borderRadius: '4px',
            border: '1px solid #ccc',
          }}
        />
        {uploadedFiles.length > 0 && (
          <div style={{ marginTop: '0.5rem', fontSize: '0.9rem', color: '#666' }}>Uploaded: {uploadedFiles.join(', ')}</div>
        )}
      </div>

      {/* Radio Buttons */}
      <div style={{ margin: '1rem 0' }}>
        <fieldset style={{ border: '1px solid #ccc', borderRadius: '4px', padding: '1rem' }}>
          <legend style={{ color: '#333' }}>Radio Options:</legend>

          <div style={{ margin: '0.5rem 0' }}>
            <input
              id="radio-1"
              type="radio"
              name="radio-group"
              value="option1"
              checked={radioValue === 'option1'}
              onChange={(e) => setRadioValue(e.target.value)}
              style={{ marginRight: '0.5rem' }}
            />
            <label htmlFor="radio-1" style={{ color: '#333' }}>
              Option 1
            </label>
          </div>

          <div style={{ margin: '0.5rem 0' }}>
            <input
              id="radio-2"
              type="radio"
              name="radio-group"
              value="option2"
              checked={radioValue === 'option2'}
              onChange={(e) => setRadioValue(e.target.value)}
              style={{ marginRight: '0.5rem' }}
            />
            <label htmlFor="radio-2" style={{ color: '#333' }}>
              Option 2
            </label>
          </div>

          <div style={{ margin: '0.5rem 0' }}>
            <input
              id="radio-3"
              type="radio"
              name="radio-group"
              value="option3"
              checked={radioValue === 'option3'}
              onChange={(e) => setRadioValue(e.target.value)}
              style={{ marginRight: '0.5rem' }}
            />
            <label htmlFor="radio-3" style={{ color: '#333' }}>
              Option 3
            </label>
          </div>
        </fieldset>
      </div>

      {/* Test Selector Elements */}
      <div
        style={{
          margin: '2rem 0',
          padding: '1rem',
          backgroundColor: '#fff3cd',
          borderRadius: '8px',
          border: '1px solid #ffeaa7',
        }}
      >
        <h3 style={{ margin: '0 0 1rem 0', color: '#333' }}>Test Selector Elements:</h3>

        {/* Button with data-hook */}
        <button
          data-hook="test-hook-button"
          onClick={() => console.log('Data-hook button clicked')}
          style={{
            margin: '0.5rem',
            padding: '0.5rem 1rem',
            backgroundColor: '#e74c3c',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
          }}
        >
          Data-hook Button
        </button>

        {/* Button with data-cy */}
        <button
          data-cy="test-cypress-button"
          onClick={() => console.log('Data-cy button clicked')}
          style={{
            margin: '0.5rem',
            padding: '0.5rem 1rem',
            backgroundColor: '#9b59b6',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
          }}
        >
          Data-cy Button
        </button>

        {/* Button with data-test */}
        <button
          data-test="test-element-button"
          onClick={() => console.log('Data-test button clicked')}
          style={{
            margin: '0.5rem',
            padding: '0.5rem 1rem',
            backgroundColor: '#f39c12',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
          }}
        >
          Data-test Button
        </button>

        {/* Button with data-qa */}
        <button
          data-qa="test-qa-button"
          onClick={() => console.log('Data-qa button clicked')}
          style={{
            margin: '0.5rem',
            padding: '0.5rem 1rem',
            backgroundColor: '#1abc9c',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
          }}
        >
          Data-qa Button
        </button>

        <br />

        {/* Button with aria-label */}
        <button
          aria-label="Close dialog button"
          onClick={() => console.log('Aria-label button clicked')}
          style={{
            margin: '0.5rem',
            padding: '0.5rem 1rem',
            backgroundColor: '#34495e',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
          }}
        >
          ×
        </button>

        {/* Button with title */}
        <button
          title="Save document to disk"
          onClick={() => console.log('Title button clicked')}
          style={{
            margin: '0.5rem',
            padding: '0.5rem 1rem',
            backgroundColor: '#2980b9',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
          }}
        >
          💾
        </button>

        {/* Input with name attribute */}
        <input
          name="user-search"
          placeholder="Search users..."
          style={{
            margin: '0.5rem',
            padding: '0.5rem',
            border: '1px solid #ccc',
            borderRadius: '4px',
            width: '150px',
          }}
        />

        {/* Button with role */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => console.log('Role button clicked')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              console.log('Role button activated via keyboard');
            }
          }}
          style={{
            display: 'inline-block',
            margin: '0.5rem',
            padding: '0.5rem 1rem',
            backgroundColor: '#27ae60',
            color: 'white',
            borderRadius: '4px',
            cursor: 'pointer',
            userSelect: 'none',
          }}
        >
          Role Button
        </div>

        {/* Button with unique class */}
        <button
          className="unique-submit-btn"
          onClick={() => console.log('Unique class button clicked')}
          style={{
            margin: '0.5rem',
            padding: '0.5rem 1rem',
            backgroundColor: '#8e44ad',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
          }}
        >
          Unique Class Button
        </button>

        {/* Button with text content only */}
        <button
          onClick={() => console.log('Text-based button clicked')}
          style={{
            margin: '0.5rem',
            padding: '0.5rem 1rem',
            backgroundColor: '#e67e22',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
          }}
        >
          Find Me By Text
        </button>
      </div>

      {/* Display current state */}
      <div
        style={{
          margin: '2rem 0',
          padding: '1rem',
          backgroundColor: '#f8f9fa',
          borderRadius: '8px',
          border: '1px solid #dee2e6',
        }}
      >
        <h3 style={{ margin: '0 0 1rem 0', color: '#333' }}>Current Values:</h3>
        <p>
          <strong>Button clicks:</strong> {clickCount}
        </p>
        <p>
          <strong>Selected option:</strong> {selectedOption}
        </p>
        <p>
          <strong>Text input:</strong> {textInput || '(empty)'}
        </p>
        <p>
          <strong>Email input:</strong> {emailInput || '(empty)'}
        </p>
        <p>
          <strong>Number input:</strong> {numberInput || '(empty)'}
        </p>
        <p>
          <strong>Textarea:</strong> {textareaInput || '(empty)'}
        </p>
        <p>
          <strong>Checkbox:</strong> {isChecked ? 'Checked' : 'Unchecked'}
        </p>
        <p>
          <strong>Radio selection:</strong> {radioValue}
        </p>
        <p>
          <strong>Uploaded files:</strong> {uploadedFiles.length > 0 ? uploadedFiles.join(', ') : '(none)'}
        </p>
      </div>
    </main>
  );
}
