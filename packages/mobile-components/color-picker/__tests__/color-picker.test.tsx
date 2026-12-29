import React from 'react';
import { Color, getColorObject } from '@tdesign/common-js/color-picker/index';
import {
  act,
  beforeEach,
  describe,
  expect,
  fireEvent,
  it,
  mockElementSizes,
  render,
  vi,
} from '@tdesign/internal-tests';

import ColorPicker from '../index';

import type { ColorPickerProps } from '../index';
import type { TypeEnum } from '../type';

const prefix = 't';
const name = `.${prefix}-color-picker`;

const makeTouch = (
  el: Element,
  eventName: string,
  touchPosition?: {
    clientX?: number;
    clientY?: number;
    pageX?: number;
    pageY?: number;
  },
) => {
  const touchInit = {
    changedTouches: [
      new Touch({
        identifier: 0,
        target: el,
        clientX: touchPosition?.clientX || 0,
        clientY: touchPosition?.clientY || 0,
        pageX: touchPosition?.pageX || 0,
        pageY: touchPosition?.pageY || 0,
      }),
    ],
    bubbles: true,
    cancelable: true,
  };

  const event = new TouchEvent(eventName, touchInit);
  el.dispatchEvent(event);
};

const renderColorPicker = (props: ColorPickerProps) => render(<ColorPicker {...props} />);

describe('ColorPicker', () => {
  describe('props', () => {
    it('type[base/multiple]', () => {
      const testCurrentProp = (type: TypeEnum, target: number) => {
        const { container } = renderColorPicker({ type });
        const dom = container.querySelectorAll(`${name}__saturation`);
        expect(dom).toHaveLength(target);
      };
      testCurrentProp(undefined, 0);
      testCurrentProp('base', 0);
      testCurrentProp('multiple', 1);
    });

    it('enableAlpha[boolean]', () => {
      const testEnableAlpha = (enableAlpha: boolean) => {
        const { container } = renderColorPicker({
          enableAlpha,
          type: 'multiple',
        });
        const alphaDom = container.querySelectorAll(`${name}__slider-wrapper--alpha-type`);
        expect(alphaDom).toHaveLength(enableAlpha ? 1 : 0);
      };
      testEnableAlpha(false);
      testEnableAlpha(true);
    });

    it('swatchColors', () => {
      const testSwatchColors = (swatchColors: Array<string> | null, target: number) => {
        const { container } = renderColorPicker({ swatchColors });
        const dom = container.querySelectorAll(`${name}__swatches-item`);
        expect(dom).toHaveLength(target);
      };
      testSwatchColors(null, 0);
      testSwatchColors([], 0);
      testSwatchColors(undefined, 10);
      testSwatchColors(['red', 'blur'], 2);
    });

    it('format[RGB/HEX/HEX8] - unsupported format fallback', () => {
      const testFormat = (format: string, target: string) => {
        const { container } = renderColorPicker({
          format: format as ColorPickerProps['format'],
          type: 'multiple',
        });
        const dom = container.querySelector(`${name}__format-item--first`);
        expect(dom.innerHTML).toBe(target);
      };
      testFormat('RGB', 'RGB');
      testFormat('123', 'RGB');
      testFormat('HEX', 'HEX');
      testFormat('HEX8', 'HEX8');
    });
  });

  describe('events', () => {
    it('onPaletteBarChange - saturation', () => {
      const testSaturation = (fixed: boolean) => {
        const onPaletteBarChange = vi.fn();
        const { container } = renderColorPicker({
          onPaletteBarChange,
          type: 'multiple',
          fixed,
        });
        const el = container.querySelector('.t-color-picker__saturation');

        act(() => {
          makeTouch(el, 'touchstart');
          makeTouch(el, 'touchmove', { pageY: 40, pageX: 0, clientY: 40 });
          makeTouch(el, 'touchmove', { pageY: 40, pageX: 0, clientY: 40 });
          makeTouch(el, 'touchmove', { pageY: 30, pageX: 0, clientY: 30 });
          makeTouch(el, 'touchend', { pageY: 30, pageX: 30, clientY: 20 });
        });

        expect(onPaletteBarChange).toHaveBeenCalledTimes(3);
        const result = 'rgba(80, 80, 80, 1)';
        const color = new Color(result);
        color.saturation = 0;
        color.value = fixed ? 0.4 : 0.8214285714285714;

        expect(onPaletteBarChange).toHaveBeenLastCalledWith({
          color: getColorObject(color),
        });
      };

      testSaturation(false);

      const restore = mockElementSizes([{ selector: `${name}__saturation`, width: 300, height: 50 }]);
      try {
        testSaturation(true);
      } finally {
        restore();
      }
    });

    describe('onChange', () => {
      beforeEach(() => mockElementSizes([{ selector: `${name}__slider`, width: 300, height: 50 }]));

      it('preset', async () => {
        const onChange = vi.fn();
        const { container } = renderColorPicker({ onChange });
        const swatch = container.querySelector(`${name}__swatches-item`);

        fireEvent.click(swatch);
        const result = 'rgb(236, 242, 254)';

        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onChange).toHaveBeenLastCalledWith(result, {
          trigger: 'preset',
          color: getColorObject(new Color(result)),
        });
      });

      it('hue slider', async () => {
        const onChange = vi.fn();
        const { container } = renderColorPicker({ onChange, type: 'multiple' });
        const el = container.querySelector('.t-color-picker__slider');

        act(() => {
          makeTouch(el, 'touchstart', { pageY: 0, pageX: 0, clientY: 30 });
          makeTouch(el, 'touchmove', { pageY: 0, pageX: 30, clientY: 30 });
          makeTouch(el, 'touchend', { pageY: 30, pageX: 40, clientY: 30 });
        });

        expect(onChange).toHaveBeenCalledTimes(2);
        const result = 'rgb(151, 91, 0)';
        expect(onChange).toHaveBeenLastCalledWith(result, {
          trigger: 'palette-hue-bar',
          color: getColorObject(new Color(result)),
        });
      });

      it('alpha slider', async () => {
        const onChange = vi.fn();
        const { container } = renderColorPicker({
          onChange,
          type: 'multiple',
          enableAlpha: true,
        });
        const el = container.querySelector('.t-color-picker__slider-wrapper--alpha-type .t-color-picker__slider');

        act(() => {
          makeTouch(el, 'touchstart', { pageY: 0, pageX: 0, clientY: 30 });
          makeTouch(el, 'touchmove', { pageY: 0, pageX: 40, clientY: 30 });
          makeTouch(el, 'touchend', { pageY: 30, pageX: 40, clientY: 30 });
        });

        expect(onChange).toHaveBeenCalledTimes(2);
        const result = 'rgb(0, 31, 151)';
        const color = new Color(result);
        color.alpha = 0.13;
        expect(onChange).toHaveBeenLastCalledWith(result, {
          trigger: 'palette-alpha-bar',
          color: getColorObject(color),
        });
      });
    });
  });
});
