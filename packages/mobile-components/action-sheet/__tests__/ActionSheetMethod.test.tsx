import { act, afterEach, describe, expect, it } from '@tdesign/internal-tests';

import { close, show } from '../ActionSheetMethod';
import ActionSheet, { ActionSheet as NamedActionSheet } from '../index';

import type { ActionSheetProps } from '../index';

describe('ActionSheet', () => {
  afterEach(async () => {
    // 清理每次测试后可能残留的 ActionSheet
    await act(async () => {
      close();
    });
  });

  describe('instanceFunctions', () => {
    it('exports show and close functions', () => {
      expect(typeof show).toBe('function');
      expect(typeof close).toBe('function');
    });

    it('calls close', async () => {
      await act(async () => {
        expect(() => {
          close();
        }).not.toThrow();
      });
    });

    it('handles show and close sequence', async () => {
      await act(async () => {
        expect(() => {
          show({ items: ['Item 1'] });
          close();
          show({ items: ['Item 2'] });
          close();
        }).not.toThrow();
      });
    });

    describe('show', () => {
      it('calls show', async () => {
        await act(async () => {
          expect(() => {
            show({
              items: ['Item 1', 'Item 2'],
            });
          }).not.toThrow();
        });
      });

      it('handles show with empty config', async () => {
        await act(async () => {
          expect(() => {
            show({});
          }).not.toThrow();
        });
      });

      it('handles show with various config options', async () => {
        await act(async () => {
          expect(() => {
            show({
              items: ['Test Item'],
              theme: 'grid',
              description: 'Test Description',
              visible: true,
            });
          }).not.toThrow();
        });
      });

      it('handles multiple show calls', async () => {
        await act(async () => {
          expect(() => {
            show({ items: ['Item 1'] });
            show({ items: ['Item 2'] });
          }).not.toThrow();
        });
      });
    });

    describe('exports', () => {
      it('exports ActionSheet as default', () => {
        expect(ActionSheet).toBeDefined();
        expect(typeof ActionSheet).toBe('function');
      });

      it('exports ActionSheetProps type', () => {
        // TypeScript type check - if this compiles, the type is exported
        const props: ActionSheetProps = {
          visible: true,
          items: ['test'],
        };
        expect(props).toBeDefined();
      });

      it('exports ActionSheet methods', () => {
        expect(ActionSheet.show).toBe(show);
        expect(ActionSheet.close).toBe(close);
        expect(typeof ActionSheet.show).toBe('function');
        expect(typeof ActionSheet.close).toBe('function');
      });

      it('has consistent exports', () => {
        // Ensure the default export is the same as the named export
        expect(ActionSheet).toBe(NamedActionSheet);
      });
    });
  });
});
