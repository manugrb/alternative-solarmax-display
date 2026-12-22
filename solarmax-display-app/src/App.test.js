import { render, screen } from '@testing-library/react';
import App from './App';

beforeEach(() => {
  global.fetch = jest.fn(() => new Promise(() => {})); // never resolves: no network in tests
});

test('renders the dashboard heading and sections', () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: /solar monitor/i })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: /general information/i })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: /results/i })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: /impact/i })).toBeInTheDocument();
});
