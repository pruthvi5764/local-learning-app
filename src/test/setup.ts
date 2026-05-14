import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

if (!('DOMMatrix' in globalThis)) {
  Object.defineProperty(globalThis, 'DOMMatrix', {
    value: class DOMMatrix {
      a = 1;
      b = 0;
      c = 0;
      d = 1;
      e = 0;
      f = 0;
    },
    configurable: true,
  });
}

if (!('Path2D' in globalThis)) {
  Object.defineProperty(globalThis, 'Path2D', {
    value: class Path2D {},
    configurable: true,
  });
}

afterEach(() => {
  cleanup();
  localStorage.clear();
});
