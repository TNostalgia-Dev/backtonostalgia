import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';
import {
  carCharge,
  carEntry,
  carLift,
  carShot,
  carSide,
  carSway,
  resetHop,
  shake,
  warp,
} from '../layout/scene';

// jsdom no tiene canvas; sin esto avisa en cada test que monta NeonRoad.
HTMLCanvasElement.prototype.getContext = () => null;

afterEach(() => {
  cleanup();
  // La velocidad del escenario es global: que no pase de un test a otro.
  warp.jump(0);
  carLift.jump(0);
  carEntry.jump(1);
  carCharge.jump(0);
  carShot.jump(0);
  carSway.jump(0);
  carSide.jump(1);
  shake.jump(0);
  resetHop();
});
