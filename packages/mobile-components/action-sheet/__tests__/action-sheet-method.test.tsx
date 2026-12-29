import { act, afterEach, describe, expect, it } from '@tdesign/internal-tests';

import { close, show } from '../ActionSheetMethod';

describe('ActionSheetMethod', () => {
  afterEach(async () => {
    // 清理每次测试后可能残留的 ActionSheet
    await act(async () => {
      close();
    });
  });

  describe('instanceFunctions', () => {
    describe('module exports', () => {
      it('export show and close functions', () => {
        expect(typeof show).toBe('function');
        expect(typeof close).toBe('function');
      });

      it('be able to call show function', async () => {
        await act(async () => {
          expect(() => {
            show({
              items: ['Item 1', 'Item 2'],
            });
          }).not.toThrow();
        });
      });

      it('be able to call close function', async () => {
        await act(async () => {
          expect(() => {
            close();
          }).not.toThrow();
        });
      });

      it('handle show with empty config', async () => {
        await act(async () => {
          expect(() => {
            show({});
          }).not.toThrow();
        });
      });

      it('handle show with various config options', async () => {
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

      it('handle multiple show calls', async () => {
        await act(async () => {
          expect(() => {
            show({ items: ['Item 1'] });
            show({ items: ['Item 2'] });
          }).not.toThrow();
        });
      });

      it('handle show and close sequence', async () => {
        await act(async () => {
          expect(() => {
            show({ items: ['Item 1'] });
            close();
            show({ items: ['Item 2'] });
            close();
          }).not.toThrow();
        });
      });
    });
  });
});
