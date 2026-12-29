import React from 'react';
import { fireEvent, mockTimeout, render, screen, waitFor } from '@tdesign/internal-tests';

import Tooltip from '../Tooltip';

import type { TdTooltipProps } from '../type';

describe('Tooltip', () => {
  const tooltipText = '弹出层内容';
  const tooltipTestId = 'tooltip-test-id';
  const triggerElement = '触发元素';

  function getTooltip() {
    return screen.queryByTestId(tooltipTestId)?.parentNode?.parentNode as HTMLDivElement;
  }

  async function renderWithProps(props: TdTooltipProps) {
    const ref = {
      current: null,
    };
    const result = render(
      <Tooltip content={<div data-testid={tooltipTestId}>{tooltipText}</div>} {...props} ref={ref}>
        {props.children || triggerElement}
      </Tooltip>,
    );

    await fireEvent.mouseEnter(result.getByText(triggerElement));
    await result.findByTestId(tooltipTestId);

    return {
      ...result,
      mouseLeave: () => {
        fireEvent.mouseLeave(result.getByText(triggerElement));
      },
      ref,
    };
  }

  describe('props', () => {
    it('showArrow[boolean]', async () => {
      const { unmount } = await renderWithProps({ showArrow: true });
      expect(getTooltip().querySelector('.t-popup__content--arrow')).toBeInTheDocument();
      unmount();

      await renderWithProps({ showArrow: false });
      expect(getTooltip().querySelector('.t-popup__content--arrow')).not.toBeInTheDocument();
    });

    it('duration[number]', async () => {
      const { ref } = await renderWithProps({
        duration: 1000,
      });

      ref.current.setVisible(true);

      expect(getTooltip()).toBeTruthy();

      await mockTimeout(() => expect(getTooltip()).toBeFalsy(), 1500);
    });

    it('destroyOnClose[boolean]', async () => {
      const destroyed = await renderWithProps({ destroyOnClose: true });
      expect(getTooltip()).toBeInTheDocument();
      destroyed.mouseLeave();
      await waitFor(() => expect(screen.queryByTestId(tooltipTestId)).not.toBeInTheDocument());
      destroyed.unmount();

      const retained = await renderWithProps({ destroyOnClose: false });
      expect(getTooltip()).toBeInTheDocument();
      retained.mouseLeave();
      await waitFor(() => expect(screen.getByTestId(tooltipTestId)).not.toBeVisible());
    });

    (['primary', 'light'] as TdTooltipProps['theme'][]).forEach((theme) => {
      it(`theme[${theme}]`, async () => {
        await renderWithProps({ theme });
        expect(getTooltip()).toHaveClass(`t-tooltip--${theme}`);
      });
    });

    (['bottom', 'left'] as TdTooltipProps['placement'][]).forEach((placement) => {
      it(`placement[${placement}]`, async () => {
        await renderWithProps({ placement });
        expect(getTooltip().dataset.popperPlacement).toEqual(placement);
      });
    });
  });

  describe('events', () => {
    it('hover - shows the tooltip', async () => {
      const { getByText, queryByTestId } = render(
        <Tooltip placement="top" destroyOnClose={false} content={<div data-testid={tooltipTestId}>{tooltipText}</div>}>
          {triggerElement}
        </Tooltip>,
      );

      expect(queryByTestId(tooltipTestId)).toBeNull();

      await fireEvent.mouseEnter(getByText(triggerElement));

      const popupElement = queryByTestId(tooltipTestId);
      expect(popupElement).not.toBeNull();
      expect(popupElement).toHaveTextContent(tooltipText);
      expect(popupElement.parentElement).toHaveStyle({
        display: 'block',
      });

      await fireEvent.mouseLeave(getByText(triggerElement));

      const popupElement2 = queryByTestId(tooltipTestId);
      expect(popupElement2).not.toBeNull();
      expect(getTooltip()).toHaveClass('t-popup--animation-leave-active');
    });
  });
});
