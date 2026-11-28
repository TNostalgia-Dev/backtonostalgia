import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// jsdom no tiene canvas; sin esto avisa en cada test que monta NeonRoad.
HTMLCanvasElement.prototype.getContext = () => null;

afterEach(() => {
  cleanup();
});
