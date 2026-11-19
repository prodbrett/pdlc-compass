import '@testing-library/jest-dom';
import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';

// Mock matchMedia for theme tests in jsdom
if (typeof window !== 'undefined' && !window.matchMedia) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

// Stub URL.createObjectURL / revokeObjectURL for export tests
if (typeof URL !== 'undefined') {
  if (!URL.createObjectURL) URL.createObjectURL = vi.fn(() => 'blob:mock');
  if (!URL.revokeObjectURL) URL.revokeObjectURL = vi.fn();
}

// Stub confirm / alert cleanly
if (typeof window !== 'undefined') {
  window.confirm = vi.fn(() => true);
  window.alert = vi.fn();
  window.scrollTo = vi.fn();
}

afterEach(() => {
  cleanup();
  localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
});
