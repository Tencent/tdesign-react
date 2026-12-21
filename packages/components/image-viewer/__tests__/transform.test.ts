/**
 * transform.test.ts — 纯函数测试
 *
 * 测试 @tdesign/common-js/image-viewer/transform 中的所有导出函数：
 * - toggleMirror / MIRROR_DEFAULT
 * - calcResetRotation / ROTATE_DEG
 * - clampScale / calcZoomInScale / calcZoomOutScale
 * - calculateTranslateOffset
 * - zoomIn / zoomOut
 * - isImageExceedsViewport
 * - DEFAULT_IMAGE_SCALE
 */
import { describe, expect, it } from 'vitest';
import {
  calcResetRotation,
  calculateTranslateOffset,
  calcZoomInScale,
  calcZoomOutScale,
  clampScale,
  DEFAULT_IMAGE_SCALE,
  isImageExceedsViewport,
  MIRROR_DEFAULT,
  ROTATE_DEG,
  toggleMirror,
  zoomIn,
  zoomOut,
} from '@tdesign/common-js/image-viewer/transform';

// ─── 常量 ────────────────────────────────────────────────────────────────
describe('constants', () => {
  describe('scenarios', () => {
    it('DEFAULT_IMAGE_SCALE', () => {
      expect(DEFAULT_IMAGE_SCALE).toEqual({
        max: 2,
        min: 0.5,
        step: 0.2,
        defaultScale: 1,
      });
    });

    it('MIRROR_DEFAULT', () => {
      expect(MIRROR_DEFAULT).toBe(1);
    });

    it('ROTATE_DEG', () => {
      expect(ROTATE_DEG).toBe(-90);
    });
  });
});

// ─── toggleMirror ────────────────────────────────────────────────────────
describe('toggleMirror', () => {
  describe('scenarios', () => {
    it('default state', () => {
      expect(toggleMirror(1)).toBe(-1);
    });

    it('mirrored state', () => {
      expect(toggleMirror(-1)).toBe(1);
    });

    it('even toggles', () => {
      let mirror = MIRROR_DEFAULT;
      for (let i = 0; i < 10; i++) {
        mirror = toggleMirror(mirror);
      }
      expect(mirror).toBe(1);
    });

    it('odd toggles', () => {
      let mirror = MIRROR_DEFAULT;
      for (let i = 0; i < 5; i++) {
        mirror = toggleMirror(mirror);
      }
      expect(mirror).toBe(-1);
    });
  });
});

// ─── calcResetRotation ──────────────────────────────────────────────────
describe('calcResetRotation', () => {
  describe('scenarios', () => {
    it('zero rotation', () => {
      expect(calcResetRotation(0)).toBe(0);
    });

    it('negative acute rotation', () => {
      expect(calcResetRotation(-90)).toBe(-90);
    });

    it('negative half rotation', () => {
      expect(calcResetRotation(-180)).toBe(-180);
    });

    it('negative reflex rotation', () => {
      expect(calcResetRotation(-270)).toBe(90);
    });

    it('negative full rotation', () => {
      expect(calcResetRotation(-360)).toBe(0);
    });

    it('negative overflow rotation', () => {
      expect(calcResetRotation(-450)).toBe(-90);
    });

    it('negative multiple rotations', () => {
      expect(calcResetRotation(-720)).toBe(0);
    });

    it('positive acute rotation', () => {
      expect(calcResetRotation(90)).toBe(90);
    });

    it('positive reflex rotation', () => {
      expect(calcResetRotation(270)).toBe(270);
    });

    it('positive full rotation', () => {
      expect(calcResetRotation(360)).toBe(0);
    });

    it('positive half rotation', () => {
      expect(calcResetRotation(180)).toBe(180);
    });

    it('positive overflow rotation', () => {
      expect(calcResetRotation(540)).toBe(180);
    });

    it('negative extended rotation', () => {
      expect(calcResetRotation(-630)).toBe(90);
    });
  });
});

// ─── clampScale ──────────────────────────────────────────────────────────
describe('clampScale', () => {
  describe('scenarios', () => {
    it('in range', () => {
      expect(clampScale(1, 0.5, 2)).toBe(1);
    });

    it('below minimum', () => {
      expect(clampScale(0.1, 0.5, 2)).toBe(0.5);
    });

    it('above maximum', () => {
      expect(clampScale(5, 0.5, 2)).toBe(2);
    });

    it('minimum boundary', () => {
      expect(clampScale(0.5, 0.5, 2)).toBe(0.5);
    });

    it('maximum boundary', () => {
      expect(clampScale(2, 0.5, 2)).toBe(2);
    });

    it('zero value', () => {
      expect(clampScale(0, 0.5, 2)).toBe(0.5);
    });

    it('negative value', () => {
      expect(clampScale(-1, 0.5, 2)).toBe(0.5);
    });
  });
});

// ─── calcZoomInScale / calcZoomOutScale ──────────────────────────────────
describe('calcZoomInScale', () => {
  describe('scenarios', () => {
    it('default step', () => {
      expect(calcZoomInScale(1, 0.2, 0.5, 2)).toBeCloseTo(1.2);
    });

    it('maximum clamp', () => {
      expect(calcZoomInScale(1.9, 0.2, 0.5, 2)).toBe(2);
    });

    it('maximum boundary', () => {
      expect(calcZoomInScale(2, 0.2, 0.5, 2)).toBe(2);
    });

    it('large step', () => {
      expect(calcZoomInScale(1, 1, 0.5, 2)).toBe(2);
    });

    it('small step', () => {
      expect(calcZoomInScale(1, 0.05, 0.5, 2)).toBeCloseTo(1.05);
    });
  });
});

describe('calcZoomOutScale', () => {
  describe('scenarios', () => {
    it('default step', () => {
      expect(calcZoomOutScale(1, 0.2, 0.5, 2)).toBeCloseTo(0.8);
    });

    it('minimum clamp', () => {
      expect(calcZoomOutScale(0.6, 0.2, 0.5, 2)).toBe(0.5);
    });

    it('minimum boundary', () => {
      expect(calcZoomOutScale(0.5, 0.2, 0.5, 2)).toBe(0.5);
    });

    it('large step', () => {
      expect(calcZoomOutScale(1, 1, 0.5, 2)).toBe(0.5);
    });
  });
});

// ─── calculateTranslateOffset ────────────────────────────────────────────
describe('calculateTranslateOffset', () => {
  describe('scenarios', () => {
    it('returns undefined when mouseOffsetX is missing', () => {
      const result = calculateTranslateOffset(1, 1.2, {
        mouseOffsetY: 50,
        currentTranslate: { translateX: 0, translateY: 0 },
      });
      expect(result).toBeUndefined();
    });

    it('returns undefined when mouseOffsetY is missing', () => {
      const result = calculateTranslateOffset(1, 1.2, {
        mouseOffsetX: 50,
        currentTranslate: { translateX: 0, translateY: 0 },
      });
      expect(result).toBeUndefined();
    });

    it('returns undefined when mouse offsets are missing', () => {
      const result = calculateTranslateOffset(1, 1.2, {
        currentTranslate: { translateX: 0, translateY: 0 },
      });
      expect(result).toBeUndefined();
    });

    it('returns undefined when options are missing', () => {
      expect(calculateTranslateOffset(1, 1.2)).toBeUndefined();
    });

    it('center offset', () => {
      const result = calculateTranslateOffset(1, 1.2, {
        mouseOffsetX: 0,
        mouseOffsetY: 0,
        currentTranslate: { translateX: 100, translateY: 50 },
      });
      expect(result).toEqual({ translateX: 120, translateY: 60 });
    });

    it('pointer offset', () => {
      const result = calculateTranslateOffset(1, 1.2, {
        mouseOffsetX: 100,
        mouseOffsetY: 50,
        currentTranslate: { translateX: 0, translateY: 0 },
      });
      expect(result.translateX).toBeCloseTo(-20);
      expect(result.translateY).toBeCloseTo(-10);
    });

    it('existing translation', () => {
      const result = calculateTranslateOffset(1, 0.8, {
        mouseOffsetX: 100,
        mouseOffsetY: 100,
        currentTranslate: { translateX: 50, translateY: 50 },
      });
      expect(result).toEqual({ translateX: 60, translateY: 60 });
    });

    it('unchanged scale', () => {
      const result = calculateTranslateOffset(1, 1, {
        mouseOffsetX: 200,
        mouseOffsetY: 200,
        currentTranslate: { translateX: 50, translateY: 50 },
      });
      expect(result).toEqual({ translateX: 50, translateY: 50 });
    });

    it('uses default currentTranslate when missing', () => {
      const result = calculateTranslateOffset(1, 1.2, {
        mouseOffsetX: 100,
        mouseOffsetY: 100,
      });
      expect(result.translateX).toBeCloseTo(-20);
      expect(result.translateY).toBeCloseTo(-20);
    });
  });
});

// ─── zoomIn / zoomOut (组合函数) ─────────────────────────────────────────
describe('zoomIn', () => {
  describe('scenarios', () => {
    it('zooms in without options', () => {
      const { newScale, zoomResult } = zoomIn(1, 0.2, 0.5, 2);
      expect(newScale).toBeCloseTo(1.2);
      expect(zoomResult.newTranslate).toBeUndefined();
    });

    it('zooms in with options', () => {
      const { newScale, zoomResult } = zoomIn(1, 0.2, 0.5, 2, {
        mouseOffsetX: 0,
        mouseOffsetY: 0,
        currentTranslate: { translateX: 100, translateY: 50 },
      });
      expect(newScale).toBeCloseTo(1.2);
      expect(zoomResult.newTranslate).toEqual({
        translateX: 120,
        translateY: 60,
      });
    });

    it('maximum boundary', () => {
      const { newScale, zoomResult } = zoomIn(2, 0.2, 0.5, 2);
      expect(newScale).toBe(2);
      expect(zoomResult.newTranslate).toBeUndefined();
    });
  });
});

describe('zoomOut', () => {
  describe('scenarios', () => {
    it('zooms out without options', () => {
      const { newScale, zoomResult } = zoomOut(1, 0.2, 0.5, 2);
      expect(newScale).toBeCloseTo(0.8);
      expect(zoomResult.newTranslate).toBeUndefined();
    });

    it('zooms out with options', () => {
      const { newScale, zoomResult } = zoomOut(1, 0.2, 0.5, 2, {
        mouseOffsetX: 100,
        mouseOffsetY: 100,
        currentTranslate: { translateX: 50, translateY: 50 },
      });
      expect(newScale).toBeCloseTo(0.8);
      expect(zoomResult.newTranslate).toEqual({
        translateX: 60,
        translateY: 60,
      });
    });

    it('minimum boundary', () => {
      const { newScale, zoomResult } = zoomOut(0.5, 0.2, 0.5, 2);
      expect(newScale).toBe(0.5);
      expect(zoomResult.newTranslate).toBeUndefined();
    });
  });
});

// ─── isImageExceedsViewport ──────────────────────────────────────────────
describe('isImageExceedsViewport', () => {
  const createMockElement = (rect: Partial<DOMRect>) => {
    const el = document.createElement('div');
    el.getBoundingClientRect = () => ({
      top: 0,
      left: 0,
      right: 800,
      bottom: 600,
      width: 800,
      height: 600,
      x: 0,
      y: 0,
      // eslint-disable-next-line @typescript-eslint/no-empty-function
      toJSON: () => {},
      ...rect,
    });
    return el;
  };

  describe('scenarios', () => {
    it('inside viewport', () => {
      const container = createMockElement({
        left: 0,
        right: 800,
        top: 0,
        bottom: 600,
      });
      const modalBox = createMockElement({
        left: 100,
        right: 700,
        top: 50,
        bottom: 550,
      });
      expect(isImageExceedsViewport(container, modalBox)).toBe(false);
    });

    it('left overflow', () => {
      const container = createMockElement({
        left: 0,
        right: 800,
        top: 0,
        bottom: 600,
      });
      const modalBox = createMockElement({
        left: -50,
        right: 700,
        top: 50,
        bottom: 550,
      });
      expect(isImageExceedsViewport(container, modalBox)).toBe(true);
    });

    it('right overflow', () => {
      const container = createMockElement({
        left: 0,
        right: 800,
        top: 0,
        bottom: 600,
      });
      const modalBox = createMockElement({
        left: 100,
        right: 900,
        top: 50,
        bottom: 550,
      });
      expect(isImageExceedsViewport(container, modalBox)).toBe(true);
    });

    it('top overflow', () => {
      const container = createMockElement({
        left: 0,
        right: 800,
        top: 0,
        bottom: 600,
      });
      const modalBox = createMockElement({
        left: 100,
        right: 700,
        top: -10,
        bottom: 550,
      });
      expect(isImageExceedsViewport(container, modalBox)).toBe(true);
    });

    it('bottom overflow', () => {
      const container = createMockElement({
        left: 0,
        right: 800,
        top: 0,
        bottom: 600,
      });
      const modalBox = createMockElement({
        left: 100,
        right: 700,
        top: 50,
        bottom: 650,
      });
      expect(isImageExceedsViewport(container, modalBox)).toBe(true);
    });

    it('all-side overflow', () => {
      const container = createMockElement({
        left: 0,
        right: 800,
        top: 0,
        bottom: 600,
      });
      const modalBox = createMockElement({
        left: -100,
        right: 900,
        top: -100,
        bottom: 700,
      });
      expect(isImageExceedsViewport(container, modalBox)).toBe(true);
    });

    it('matching bounds', () => {
      const container = createMockElement({
        left: 0,
        right: 800,
        top: 0,
        bottom: 600,
      });
      const modalBox = createMockElement({
        left: 0,
        right: 800,
        top: 0,
        bottom: 600,
      });
      expect(isImageExceedsViewport(container, modalBox)).toBe(false);
    });

    it('left boundary', () => {
      const container = createMockElement({
        left: 0,
        right: 800,
        top: 0,
        bottom: 600,
      });
      const modalBox = createMockElement({
        left: 0,
        right: 700,
        top: 50,
        bottom: 550,
      });
      expect(isImageExceedsViewport(container, modalBox)).toBe(false);
    });

    it('right boundary', () => {
      const container = createMockElement({
        left: 0,
        right: 800,
        top: 0,
        bottom: 600,
      });
      const modalBox = createMockElement({
        left: 100,
        right: 800,
        top: 50,
        bottom: 550,
      });
      expect(isImageExceedsViewport(container, modalBox)).toBe(false);
    });

    it('top boundary', () => {
      const container = createMockElement({
        left: 0,
        right: 800,
        top: 0,
        bottom: 600,
      });
      const modalBox = createMockElement({
        left: 100,
        right: 700,
        top: 0,
        bottom: 550,
      });
      expect(isImageExceedsViewport(container, modalBox)).toBe(false);
    });

    it('bottom boundary', () => {
      const container = createMockElement({
        left: 0,
        right: 800,
        top: 0,
        bottom: 600,
      });
      const modalBox = createMockElement({
        left: 100,
        right: 700,
        top: 50,
        bottom: 600,
      });
      expect(isImageExceedsViewport(container, modalBox)).toBe(false);
    });
  });
});
