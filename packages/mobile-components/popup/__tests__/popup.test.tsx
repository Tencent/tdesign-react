import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render } from '@tdesign/internal-tests';

import Popup from '../Popup';

describe('Popup', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('props', () => {
    it('visible[boolean]', () => {
      const { rerender } = render(<Popup visible={false} />);
      expect(document.querySelector('.t-popup')).toHaveStyle({
        display: 'none',
      });

      rerender(<Popup visible />);
      expect(document.querySelector('.t-popup')).toBeVisible();
    });

    it('defaultVisible', () => {
      render(<Popup defaultVisible />);
      expect(document.querySelector('.t-popup')).toBeVisible();
    });

    // duration
    it('duration', async () => {
      const { rerender } = render(<Popup visible={false} duration={500} placement="center" />);

      const el = document.querySelector('.t-popup');
      expect(el).toBeTruthy();
      expect(document.querySelector('.t-popup--center')).toBeTruthy();

      // 模拟 visible 变为 true
      rerender(<Popup visible={true} duration={500} placement="center" />);

      // 模拟经过 100ms 动画保持
      await act(async () => {
        vi.advanceTimersByTime(100);
      });
      expect(el.classList.contains('fade-zoom-enter-active')).toBeTruthy();

      // 模拟经过 100ms 动画保持
      await act(async () => {
        vi.advanceTimersByTime(100);
      });
      expect(el.classList.contains('fade-zoom-enter-active')).toBeTruthy();

      // 模拟经过 300ms 动画结束
      await act(async () => {
        vi.advanceTimersByTime(300);
      });
      expect(el.classList.contains('fade-zoom-enter-active')).toBeFalsy();

      render(<Popup visible={true} duration={0} />);
      const el1 = document.querySelector('.t-popup');
      expect(el1).toBeTruthy();
      expect(el1.classList.contains('fade-zoom-enter-active')).toBeFalsy();
    });

    // zIndex
    it('zIndex', async () => {
      render(<Popup visible={true} zIndex={9999} />);
      const popup = document.querySelector('.t-popup');
      expect(popup).toBeTruthy();
      expect((popup as HTMLElement).style.zIndex).toBe('9999');
    });

    it('showOverlay[boolean]', () => {
      const { rerender } = render(<Popup visible showOverlay={false} />);
      expect(document.querySelector('.t-overlay')).not.toBeInTheDocument();

      rerender(<Popup visible showOverlay />);
      expect(document.querySelector('.t-overlay')).toBeInTheDocument();
    });

    // closeBtn
    it('closeBtn', async () => {
      render(<Popup visible={true} closeBtn={<span className="close-button">Button</span>} />);
      expect(document.querySelector('.close-button')).toBeTruthy();
    });

    // attach
    it('attach', async () => {
      const { container } = render(
        <div>
          <Popup visible={true} attach={() => document.querySelector('#popup-attach')} />
          <div id="popup-attach"></div>
        </div>,
      );
      const mountedInAttach = container.querySelector('#popup-attach .t-popup');
      expect(mountedInAttach).toBeTruthy();
    });

    // destroyOnClose
    it('destroyOnClose', async () => {
      const { rerender } = render(<Popup visible={true} destroyOnClose={true} duration={100} />);

      expect(document.querySelector('.t-popup')).not.toBeNull();

      rerender(<Popup visible={false} destroyOnClose={true} duration={100} />);
      await act(async () => {
        vi.advanceTimersByTime(100);
      });
      expect(document.querySelector('.t-popup')).toBeNull();
    });

    it('preventScrollThrough', async () => {
      render(<Popup visible={true} showOverlay={true} preventScrollThrough={true} />);

      const classNames = document.body.className;
      expect(classNames).toBe('t-overlay--lock t-popup--lock');
    });

    it('overlayProps - background color', () => {
      const backgroundColor = 'rgba(0, 0, 0, 0.5)';

      render(
        <Popup
          visible={true}
          showOverlay={true}
          overlayProps={{ backgroundColor }} // 传递 overlayProps
        />,
      );

      const overlay = document.querySelector('.t-overlay');
      expect(overlay).toHaveStyle(`background-color: ${backgroundColor}`);
    });

    it.each(['top', 'center', 'bottom', 'left', 'right'] as const)('placement[%s]', (placement) => {
      render(<Popup visible placement={placement} />);
      expect(document.querySelector(`.t-popup--${placement}`)).toBeInTheDocument();
    });
  });

  describe('events', () => {
    it('onOpen, onOpened, onClose and onClosed - controlled mode', async () => {
      const onOpen = vi.fn();
      const onOpened = vi.fn();
      const onClose = vi.fn();
      const onClosed = vi.fn();
      const onVisibleChange = vi.fn();
      const { rerender } = render(
        <Popup
          visible={false}
          onOpen={onOpen}
          onOpened={onOpened}
          onClose={onClose}
          onClosed={onClosed}
          onVisibleChange={onVisibleChange}
        />,
      );

      rerender(
        <Popup
          visible={true}
          onOpen={onOpen}
          onOpened={onOpened}
          onClose={onClose}
          onClosed={onClosed}
          onVisibleChange={onVisibleChange}
        />,
      );
      expect(onOpen).toHaveBeenCalledTimes(1);
      await act(async () => {
        await vi.runAllTimersAsync();
      });
      expect(onOpened).toHaveBeenCalledTimes(1);

      rerender(
        <Popup
          visible={false}
          onOpen={onOpen}
          onOpened={onOpened}
          onClose={onClose}
          onClosed={onClosed}
          onVisibleChange={onVisibleChange}
        />,
      );
      await act(async () => {
        await vi.runAllTimersAsync();
      });
      expect(onClosed).toHaveBeenCalledTimes(1);
      expect(onVisibleChange).not.toHaveBeenCalled();
    });
  });

  describe('scenarios', () => {
    it('close on close button click (uncontrolled)', async () => {
      const onClose = vi.fn();
      const onVisibleChange = vi.fn();
      render(<Popup defaultVisible={true} closeBtn onClose={onClose} onVisibleChange={onVisibleChange} />);
      const closeBtn = document.querySelector('.t-popup__close');
      fireEvent.click(closeBtn);
      vi.advanceTimersByTime(0);
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(onVisibleChange).toHaveBeenCalledWith(false, 'close-btn');
      const popup = document.querySelector('.t-popup');
      expect(popup.classList.contains('slide-top-leave-active')).toBe(true);
    });

    describe('closeOnOverlayClick', () => {
      it('closes the uncontrolled popup on an overlay click', async () => {
        const onClose = vi.fn();
        const onVisibleChange = vi.fn();
        render(
          <Popup
            defaultVisible={true}
            showOverlay
            closeOnOverlayClick
            onClose={onClose}
            onVisibleChange={onVisibleChange}
          />,
        );
        const overlay = document.querySelector('.t-overlay');
        fireEvent.click(overlay);
        vi.advanceTimersByTime(0);
        expect(onClose).toHaveBeenCalledTimes(1);
        expect(onVisibleChange).toHaveBeenCalledWith(false, 'overlay');
        const popup = document.querySelector('.t-popup');
        expect(popup.classList.contains('slide-top-leave-active')).toBe(true);
      });

      it('ignores overlay clicks when disabled', async () => {
        const onClose = vi.fn();
        const onVisibleChange = vi.fn();
        render(
          <Popup
            defaultVisible={true}
            showOverlay
            closeOnOverlayClick={false}
            onClose={onClose}
            onVisibleChange={onVisibleChange}
          />,
        );
        const overlay = document.querySelector('.t-overlay');
        fireEvent.click(overlay);
        vi.advanceTimersByTime(0);
        expect(onClose).not.toHaveBeenCalled();
        expect(onVisibleChange).not.toHaveBeenCalled();
        const popup = document.querySelector('.t-popup');
        expect(popup.className).not.toContain('leave-active');
      });
    });
  });
});
