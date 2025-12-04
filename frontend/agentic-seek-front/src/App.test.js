import { render, screen } from '@testing-library/react';
import { ThemeProvider } from './contexts/ThemeContext';

// Mock axios before importing App
jest.mock('axios', () => ({
  get: jest.fn(() => Promise.resolve({ data: {} })),
  post: jest.fn(() => Promise.resolve({ data: {} })),
}));

// Mock the react-markdown component to avoid ESM issues
jest.mock('react-markdown', () => {
  return function MockReactMarkdown({ children }) {
    return <div data-testid="mock-markdown">{children}</div>;
  };
});

// Mock the PresenceMode component CSS
jest.mock('./components/PresenceMode.css', () => ({}));

// Import App after mocks are set up
import App from './App';

test('renders AgenticSeek header', () => {
  render(
    <ThemeProvider>
      <App />
    </ThemeProvider>
  );
  const headerElement = screen.getByText(/AgenticSeek/i);
  expect(headerElement).toBeInTheDocument();
});

test('renders Chat Interface section', () => {
  render(
    <ThemeProvider>
      <App />
    </ThemeProvider>
  );
  const chatSection = screen.getByText(/Chat Interface/i);
  expect(chatSection).toBeInTheDocument();
});

test('renders Presence toggle button', () => {
  render(
    <ThemeProvider>
      <App />
    </ThemeProvider>
  );
  const presenceButton = screen.getByLabelText(/Enable presence mode/i);
  expect(presenceButton).toBeInTheDocument();
});
