import React from 'react';
import { describe, expect, fireEvent, it, render, vi, waitFor } from '@tdesign/internal-tests';

import Popover from '../index';

describe('Popover', () => {
  describe('props', () => {
    it('showArrow[boolean]', async () => {
      const popover = (showArrow: boolean) => (
        <Popover content="Test" showArrow={showArrow}>
          <button>Trigger</button>
        </Popover>
      );
      const { container, getByRole, rerender } = render(popover(true));
      fireEvent.click(getByRole('button'));
      await waitFor(() => expect(container.querySelector('.t-popover__arrow')).toBeInTheDocument());

      rerender(popover(false));
      expect(container.querySelector('.t-popover')).toBeInTheDocument();
      expect(container.querySelector('.t-popover__arrow')).not.toBeInTheDocument();
    });

    // 测试visible
    it('visible', () => {
      const { container } = render(
        <Popover content="Test" visible={true}>
          <button>Trigger</button>
        </Popover>,
      );

      expect(container.querySelector('.t-popover')).not.toHaveStyle('display: none');
    });

    // 测试triggerElement方式触发是否有效
    it('triggerElement', async () => {
      const { container } = render(
        <Popover content="Test" triggerElement={<span className="custom-trigger">Custom</span>} />,
      );

      expect(container.querySelector('.custom-trigger')).toHaveTextContent('Custom');

      fireEvent.click(container.querySelector('.custom-trigger') as HTMLElement);

      await waitFor(() => {
        expect(container.querySelector('.t-popover')).toBeTruthy();
      });
    });

    // 测试非受控模式
    it('defaultVisible', async () => {
      const { container } = render(
        <Popover content="Test" defaultVisible={true}>
          <button>Trigger</button>
        </Popover>,
      );

      await waitFor(() => {
        expect(container.querySelector('.t-popover')).not.toHaveStyle('display: none');
      });
    });

    // 测试外接类
    it('className', () => {
      const { container } = render(
        <Popover content="Test" className="custom-popover">
          <button>Trigger</button>
        </Popover>,
      );

      expect(container.querySelector('.t-popover__wrapper')).toHaveClass('custom-popover');
    });

    // 测试內联样式
    it('style', () => {
      const { container } = render(
        <Popover content="Test" style={{ backgroundColor: 'red' }}>
          <button>Trigger</button>
        </Popover>,
      );

      expect(container.querySelector('.t-popover__wrapper')).toHaveStyle('background-color: rgb(255, 0, 0)');
    });

    it.each([
      'top',
      'bottom',
      'left',
      'right',
      'top-left',
      'top-right',
      'bottom-left',
      'bottom-right',
      'left-top',
      'left-bottom',
      'right-top',
      'right-bottom',
    ] as const)('placement[%s]', async (placement) => {
      const { container } = render(
        <Popover content="Test" placement={placement} visible>
          <button>Trigger</button>
        </Popover>,
      );
      await waitFor(() =>
        expect(container.querySelector('.t-popover')).toHaveAttribute('data-popper-placement', placement),
      );
    });

    it.each(['dark', 'light', 'brand', 'success', 'warning', 'error'] as const)('theme[%s]', async (theme) => {
      const { container } = render(
        <Popover content="Test" theme={theme}>
          <button>Trigger</button>
        </Popover>,
      );
      fireEvent.click(container.querySelector('button') as HTMLElement);
      await waitFor(() => expect(container.querySelector('.t-popover__content')).toHaveClass(`t-popover--${theme}`));
    });

    describe('content', () => {
      // 测试字符串内容渲染
      it('content[string]', async () => {
        const { container } = render(
          <Popover content="String content">
            <button>Trigger</button>
          </Popover>,
        );

        fireEvent.click(container.querySelector('button') as HTMLElement);

        await waitFor(() => {
          expect(container.querySelector('.t-popover__content')).toHaveTextContent('String content');
        });
      });

      // 测试JSX内容渲染
      it('content[TNode]', async () => {
        const { container } = render(
          <Popover content={<div className="custom-content">JSX content</div>}>
            <button>Trigger</button>
          </Popover>,
        );

        fireEvent.click(container.querySelector('button') as HTMLElement);

        await waitFor(() => {
          expect(container.querySelector('.custom-content')).toHaveTextContent('JSX content');
        });
      });

      // 测试空内容
      it('content[null]', async () => {
        const { container } = render(
          <Popover content={null}>
            <button>Trigger</button>
          </Popover>,
        );

        fireEvent.click(container.querySelector('button') as HTMLElement);

        await waitFor(() => {
          expect(container.querySelector('.t-popover__content')).toHaveTextContent('');
        });
      });
    });
  });

  describe('events', () => {
    // 监听 visible 的变化
    it('onVisibleChange', async () => {
      const onVisibleChange = vi.fn();
      const { container } = render(
        <Popover content="Test" onVisibleChange={onVisibleChange}>
          <button>Trigger</button>
        </Popover>,
      );

      fireEvent.click(container.querySelector('button') as HTMLElement);

      await waitFor(() => {
        expect(onVisibleChange).toHaveBeenCalledWith(true);
      });
    });
  });

  describe('instanceFunctions', () => {
    // 测试组件ref暴露
    it('updatePopper', () => {
      const ref = React.createRef<any>();
      render(
        <Popover content="Test" ref={ref}>
          <button>Trigger</button>
        </Popover>,
      );

      expect(ref.current).toBeTruthy();
      expect(typeof ref.current.updatePopper).toBe('function');
      expect(() => ref.current.updatePopper()).not.toThrow();
    });
  });

  describe('scenarios', () => {
    // 测试点击内部关闭
    it('clicking the trigger again hides the popover', async () => {
      const { container } = render(
        <Popover content="Test">
          <button>Trigger</button>
        </Popover>,
      );

      const trigger = container.querySelector('button') as HTMLElement;

      fireEvent.click(trigger);
      await waitFor(() => {
        expect(container.querySelector('.t-popover')).not.toHaveStyle('display: none');
      });

      fireEvent.click(trigger);
      await waitFor(() => {
        expect(container.querySelector('.t-popover')).toHaveStyle('display: none');
      });
    });

    // 测试placement变化是否成功
    it('placement update', async () => {
      const { container, rerender } = render(
        <Popover content="Test" placement="top" visible={true}>
          <button>Trigger</button>
        </Popover>,
      );

      await waitFor(() => {
        expect(container.querySelector('.t-popover')).toHaveAttribute('data-popper-placement', 'top');
      });

      rerender(
        <Popover content="Test" placement="bottom" visible={true}>
          <button>Trigger</button>
        </Popover>,
      );

      await waitFor(() => {
        expect(container.querySelector('.t-popover')).toHaveAttribute('data-popper-placement', 'bottom');
      });
    });

    // 测试组件卸载是否成功
    it('component unmount cleanup', () => {
      const { container, unmount } = render(
        <Popover content="Test" visible={true}>
          <button>Trigger</button>
        </Popover>,
      );

      expect(container.querySelector('.t-popover')).toBeTruthy();
      expect(() => unmount()).not.toThrow();
    });

    describe('closeOnClickOutside', () => {
      // 测试内外点击，内部点击不关闭，外部点击关闭
      it('hides the popover after an outside click', async () => {
        const { container } = render(
          <div>
            <Popover content="Test" closeOnClickOutside={true}>
              <button>Trigger</button>
            </Popover>
            <div className="outside">Outside</div>
          </div>,
        );

        fireEvent.click(container.querySelector('button') as HTMLElement);
        await waitFor(() => {
          expect(container.querySelector('.t-popover')).toBeTruthy();
        });

        fireEvent.click(container.querySelector('.outside') as HTMLElement);
        await waitFor(() => {
          expect(container.querySelector('.t-popover')).toHaveStyle('display: none');
        });
      });

      // 测试closeOnClickOutside属性
      it('keeps the popover visible when disabled', async () => {
        const { container } = render(
          <div>
            <Popover content="Test" closeOnClickOutside={false}>
              <button>Trigger</button>
            </Popover>
            <div className="outside">Outside</div>
          </div>,
        );

        fireEvent.click(container.querySelector('button') as HTMLElement);
        await waitFor(() => {
          expect(container.querySelector('.t-popover')).not.toHaveStyle('display: none');
        });

        fireEvent.click(container.querySelector('.outside') as HTMLElement);
        await waitFor(() => {
          expect(container.querySelector('.t-popover')).not.toHaveStyle('display: none');
        });
      });
    });
  });
});
