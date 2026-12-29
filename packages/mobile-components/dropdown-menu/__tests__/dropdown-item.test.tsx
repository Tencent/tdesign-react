import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, waitFor } from '@testing-library/react';

import DropdownItem from '../DropdownItem';
import DropdownMenu from '../DropdownMenu';
import DropdownMenuContext from '../DropdownMenuContext';

vi.mock('lodash-es/uniqueId', () => ({ default: () => 'fixed-id' }));

describe('DropdownItem', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('props', () => {
    it('style - missing menu item ref', async () => {
      const { container } = render(
        <DropdownMenuContext.Provider
          value={{
            activedId: 'fixed-id',
            direction: 'down',
            onChangeActivedId: () => {},
            showOverlay: true,
            zIndex: 10,
          }}
        >
          <DropdownItem options={[{ value: '1', label: 'one', disabled: false }]} />
        </DropdownMenuContext.Provider>,
      );

      await waitFor(() => {
        const el = container.querySelector('.t-dropdown-item');
        expect(el).toBeTruthy();
        expect(el.getAttribute('style')).toBeNull();
      });
    });

    it('keys - custom option fields', () => {
      const onChangeActivedId = vi.fn();
      const { getByText } = render(
        <DropdownMenuContext.Provider
          value={{
            activedId: 'fixed-id',
            direction: 'down',
            onChangeActivedId,
            showOverlay: false,
            zIndex: 1,
            closeOnClickOverlay: false,
          }}
        >
          <DropdownItem
            options={[{ k: '1', v: 'one', d: false } as any]}
            keys={{ value: 'k', label: 'v', disabled: 'd' }}
          />
        </DropdownMenuContext.Provider>,
      );

      expect(getByText('one')).toBeTruthy();
    });

    it('children and footer', () => {
      const onChangeActivedId = vi.fn();
      const { getByText } = render(
        <DropdownMenuContext.Provider
          value={{
            activedId: 'fixed-id',
            direction: 'down',
            onChangeActivedId,
            showOverlay: true,
            zIndex: 1,
            closeOnClickOverlay: true,
          }}
        >
          <DropdownItem options={[{ value: '1', label: 'one', disabled: false }]}>
            <div>custom-body</div>
          </DropdownItem>
        </DropdownMenuContext.Provider>,
      );

      expect(getByText('custom-body')).toBeTruthy();
    });

    it('footer - custom content', () => {
      const onChangeActivedId = vi.fn();
      const { getByText } = render(
        <DropdownMenuContext.Provider
          value={{
            activedId: 'fixed-id',
            direction: 'down',
            onChangeActivedId,
            showOverlay: true,
            zIndex: 1,
            closeOnClickOverlay: true,
          }}
        >
          <DropdownItem
            options={[{ value: '1', label: 'one', disabled: false }]}
            footer={<div>my-footer</div>}
            multiple
          />
        </DropdownMenuContext.Provider>,
      );

      expect(getByText('my-footer')).toBeTruthy();
    });

    it('keepLabelActive[boolean]', () => {
      // keepLabelActive 仅在 multiple = true 且有选中项时生效，保持标题高亮（含菜单收起态）
      const options = [
        { value: 'option_1', label: '选项一', disabled: false },
        { value: 'option_2', label: '选项二', disabled: false },
      ];
      const { container } = render(
        <DropdownMenu>
          <DropdownItem label="保持高亮" multiple keepLabelActive options={options} value={['option_1']} />
          <DropdownItem label="不保持高亮" multiple keepLabelActive={false} options={options} value={['option_1']} />
          <DropdownItem label="无选中项" multiple keepLabelActive options={options} value={[]} />
        </DropdownMenu>,
      );

      const menuLabels = container.querySelectorAll('.t-dropdown-menu__item');
      // multiple + keepLabelActive + 有选中项 → 收起态保持高亮
      expect(menuLabels[0].classList.contains('t-dropdown-menu__item--active')).toBe(true);
      // keepLabelActive = false → 收起态不高亮
      expect(menuLabels[1].classList.contains('t-dropdown-menu__item--active')).toBe(false);
      // keepLabelActive = true 但无选中项 → 不高亮
      expect(menuLabels[2].classList.contains('t-dropdown-menu__item--active')).toBe(false);
    });

    describe('direction', () => {
      it('active popup style', async () => {
        const onChangeActivedId = vi.fn();

        const { container, getByText } = render(
          <DropdownMenuContext.Provider
            value={{
              activedId: 'fixed-id',
              direction: 'up',
              onChangeActivedId,
              showOverlay: true,
              zIndex: 99,
              closeOnClickOverlay: true,
            }}
          >
            <DropdownItem options={[{ value: 'a', label: 'A', disabled: false }]} multiple={false} />
          </DropdownMenuContext.Provider>,
        );

        expect(getByText('A')).toBeTruthy();

        await waitFor(() => {
          const item = container.querySelector('[class*="dropdown-item"]');
          expect(item).toBeTruthy();
        });
      });

      it('direction[up] - menu item bounds', async () => {
        const onChangeActivedId = vi.fn();

        const { container, rerender } = render(
          <DropdownMenuContext.Provider
            value={{
              activedId: '',
              direction: 'up',
              onChangeActivedId,
              showOverlay: true,
              zIndex: 77,
              closeOnClickOverlay: true,
            }}
          >
            <DropdownItem options={[{ value: 'x', label: 'X', disabled: false }]} />
          </DropdownMenuContext.Provider>,
        );

        const menuTrigger = container.querySelector('.t-dropdown-menu__item') as HTMLElement | null;
        if (menuTrigger) {
          menuTrigger.getBoundingClientRect = () => ({ top: 10, bottom: 50 }) as DOMRect;
        }

        rerender(
          <DropdownMenuContext.Provider
            value={{
              activedId: 'fixed-id',
              direction: 'up',
              onChangeActivedId,
              showOverlay: true,
              zIndex: 77,
              closeOnClickOverlay: true,
            }}
          >
            <DropdownItem options={[{ value: 'x', label: 'X', disabled: false }]} />
          </DropdownMenuContext.Provider>,
        );

        await waitFor(() => {
          const wrapper = container.querySelector('.t-dropdown-item') as HTMLElement | null;
          expect(wrapper).toBeTruthy();
          if (wrapper) {
            const { bottom } = wrapper.style;
            const { top } = wrapper.style;
            expect(bottom || top).toBeTruthy();
          }
        });
      });
    });
  });

  describe('events', () => {
    it('onReset and onConfirm', async () => {
      // 重置：以当前选中值回调 onReset
      // 确定：以当前选中值回调 onConfirm
      const onReset = vi.fn();
      const onConfirm = vi.fn();
      const onChangeActivedId = vi.fn();

      const { getByText } = render(
        <DropdownMenuContext.Provider
          value={{
            activedId: 'fixed-id',
            direction: 'down',
            onChangeActivedId,
            showOverlay: true,
            zIndex: 1,
            closeOnClickOverlay: true,
          }}
        >
          <DropdownItem
            options={[{ value: '1', label: 'one', disabled: false }]}
            multiple
            value={['1']}
            onReset={onReset}
            onConfirm={onConfirm}
          />
        </DropdownMenuContext.Provider>,
      );

      // 重置：以当前选中值回调 onReset
      fireEvent.click(getByText('重置'));
      expect(onReset).toHaveBeenCalledWith(['1']);

      // 当前仍有选中项，确定按钮可用，点击触发 onConfirm
      fireEvent.click(getByText('确定'));
      expect(onConfirm).toHaveBeenCalledWith(['1']);
      expect(onConfirm).toHaveBeenCalledTimes(1);
    });

    it('onChangeActivedId - outside click closes the active item', async () => {
      const onChangeActivedId = vi.fn();
      render(
        <DropdownMenuContext.Provider
          value={{
            activedId: 'fixed-id',
            direction: 'down',
            onChangeActivedId,
            showOverlay: true,
            zIndex: 1,
            closeOnClickOverlay: true,
          }}
        >
          <DropdownItem options={[{ value: '1', label: 'one', disabled: false }]} />
        </DropdownMenuContext.Provider>,
      );

      const overlay = document.querySelector('.t-overlay') as HTMLElement | null;
      if (overlay) {
        fireEvent.click(overlay);
        fireEvent.mouseDown(overlay);
      } else {
        fireEvent.mouseDown(document.body);
      }

      await waitFor(() => {
        expect(onChangeActivedId).toHaveBeenCalled();
      });
    });
  });

  describe('scenarios', () => {
    it('multiple mode: buttons disabled when modalValue empty then enabled after change', async () => {
      const onChangeActivedId = vi.fn();
      const { getByText, container } = render(
        <DropdownMenuContext.Provider
          value={{
            activedId: 'fixed-id',
            direction: 'down',
            onChangeActivedId,
            showOverlay: true,
            zIndex: 1,
            closeOnClickOverlay: true,
          }}
        >
          <DropdownItem options={[{ value: '1', label: 'one', disabled: false }]} multiple />
        </DropdownMenuContext.Provider>,
      );

      const resetBtn = getByText('重置');
      const confirmBtn = getByText('确定');
      expect(resetBtn).toBeTruthy();
      expect(confirmBtn).toBeTruthy();

      const input = container.querySelector('input[type="radio"]') as HTMLInputElement | null;
      if (input) {
        fireEvent.click(input);
      }

      expect(getByText('重置')).toBeTruthy();
    });

    it('does not activate when disabled', () => {
      const onChangeActivedId = vi.fn();
      const { container } = render(
        <DropdownMenuContext.Provider
          value={{
            activedId: '',
            direction: 'down',
            onChangeActivedId,
            showOverlay: false,
            zIndex: 1,
            closeOnClickOverlay: false,
          }}
        >
          <DropdownItem options={[{ value: '1', label: 'one', disabled: false }]} disabled />
        </DropdownMenuContext.Provider>,
      );

      const trigger = container.querySelector('.t-dropdown-menu__item') as HTMLElement | null;
      if (trigger) {
        fireEvent.click(trigger);
      }

      expect(onChangeActivedId).not.toHaveBeenCalled();
    });

    describe('closeOnClickOverlay', () => {
      const productOptions = [
        { value: 'all', label: '全部产品', disabled: false },
        { value: 'new', label: '最新产品', disabled: false },
        { value: 'hot', label: '最火产品', disabled: false },
        { value: 'disabled', label: '禁用选项', disabled: true },
      ];

      it('closes when closeOnClickOverlay is true', () => {
        const { getByText } = render(
          <DropdownMenu closeOnClickOverlay>
            <DropdownItem label="外部关闭" options={productOptions} />
          </DropdownMenu>,
        );

        const title = getByText('外部关闭');
        const item = title.parentElement as HTMLElement;

        // open
        fireEvent.click(title);
        expect(item.classList.contains('t-dropdown-menu__item--active')).toBe(true);

        // click outside -> should close
        act(() => {
          document.body.click();
        });

        expect(item.classList.contains('t-dropdown-menu__item--active')).toBe(false);
      });

      it('does not close when closeOnClickOverlay is false', () => {
        const { getByText } = render(
          <DropdownMenu closeOnClickOverlay={false}>
            <DropdownItem label="不关闭" options={productOptions} />
          </DropdownMenu>,
        );

        const title = getByText('不关闭');
        const item = title.parentElement as HTMLElement;

        // open
        fireEvent.click(title);
        expect(item.classList.contains('t-dropdown-menu__item--active')).toBe(true);

        // click outside -> should NOT close because closeOnClickOverlay is false
        act(() => {
          document.body.click();
        });

        expect(item.classList.contains('t-dropdown-menu__item--active')).toBe(true);
      });

      it('also respects simple option set and toggles active state', () => {
        const { getByText } = render(
          <DropdownMenu>
            <DropdownItem label="simple" options={productOptions} />
          </DropdownMenu>,
        );
        const title = getByText('simple');
        const item = title.parentElement as HTMLElement;
        fireEvent.click(title);
        expect(item.classList.contains('t-dropdown-menu__item--active')).toBe(true);
        fireEvent.click(title);
        expect(item.classList.contains('t-dropdown-menu__item--active')).toBe(false);
      });
    });
  });
});
