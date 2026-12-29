import React from 'react';
import { vi } from 'vitest';
import { describe, expect, fireEvent, it, render } from '@tdesign/internal-tests';

import { RateIcon } from '../RateIcon';

describe('RateIcon', () => {
  describe('props', () => {
    it('isSelected[boolean]', () => {
      const props = {
        size: 24,
        icon: [],
        color: '',
        isCurrent: false,
        isHalf: false,
      };
      const { container, rerender } = render(<RateIcon {...props} isSelected />);
      expect(container.querySelector('.t-rate__icon')).toHaveClass('t-rate__icon--selected');

      rerender(<RateIcon {...props} isSelected={false} />);
      expect(container.querySelector('.t-rate__icon')).toHaveClass('t-rate__icon--unselected');
    });

    it('isCurrent', () => {
      const { container } = render(
        <RateIcon size={24} icon={[]} color="" isCurrent={true} isSelected={false} isHalf={false} />,
      );
      const icon = container.querySelector('.t-rate__icon');
      expect(icon).toHaveClass('t-rate__icon--current');
    });

    it('isHalf', () => {
      const { container } = render(
        <RateIcon size={24} icon={[]} color="" isCurrent={false} isSelected={true} isHalf={true} />,
      );
      expect(container.querySelector('.t-rate__icon-left')).toBeInTheDocument();
    });

    it('isHalf and isSelected[boolean]', () => {
      const props = {
        size: 24,
        icon: [],
        color: '',
        isCurrent: false,
        isHalf: true,
      };
      const { container, rerender } = render(<RateIcon {...props} isSelected />);
      expect(container.querySelector('.t-rate__icon-left')).toHaveClass('t-rate__icon-left--selected');

      rerender(<RateIcon {...props} isSelected={false} />);
      expect(container.querySelector('.t-rate__icon-left')).toHaveClass('t-rate__icon-left--unselected');
    });

    it('isCurrent and isSelected', () => {
      const { container } = render(
        <RateIcon size={24} icon={[]} color="" isCurrent={true} isSelected={true} isHalf={false} />,
      );
      const icon = container.querySelector('.t-rate__icon');
      expect(icon).toHaveClass('t-rate__icon--current');
      expect(icon).toHaveClass('t-rate__icon--selected');
    });

    it('isCurrent and isHalf', () => {
      const { container } = render(
        <RateIcon size={24} icon={[]} color="" isCurrent={true} isSelected={true} isHalf={true} />,
      );
      const icon = container.querySelector('.t-rate__icon');
      expect(icon).toHaveClass('t-rate__icon--current');
      expect(container.querySelector('.t-rate__icon-left')).toBeInTheDocument();
    });

    describe('icon', () => {
      it('default star', () => {
        const { container } = render(
          <RateIcon size={24} icon={[]} color="" isCurrent={false} isSelected={false} isHalf={false} />,
        );
        expect(container.querySelector('.t-rate__icon')).toBeInTheDocument();
      });

      it('icon[function]', () => {
        const CustomIcon = () => <span>★</span>;
        const { container } = render(
          <RateIcon size={24} icon={[CustomIcon]} color="" isCurrent={false} isSelected={false} isHalf={false} />,
        );
        expect(container.querySelector('.t-rate__icon')).toBeInTheDocument();
      });

      it('icon[TNode]', () => {
        const customIcon = <span>☆</span>;
        const { container } = render(
          <RateIcon size={24} icon={[customIcon]} color="" isCurrent={false} isSelected={false} isHalf={false} />,
        );
        expect(container.querySelector('.t-rate__icon')).toBeInTheDocument();
      });

      it('icon[undefined]', () => {
        const { container } = render(
          <RateIcon size={24} icon={undefined} color="" isCurrent={false} isSelected={false} isHalf={false} />,
        );
        expect(container.querySelector('.t-rate__icon')).toBeInTheDocument();
      });

      it('icon[null]', () => {
        const { container } = render(
          <RateIcon size={24} icon={[null, null]} color="" isCurrent={false} isSelected={false} isHalf={false} />,
        );
        expect(container.querySelector('.t-rate__icon')).toBeInTheDocument();
      });

      it('icon[string]', () => {
        const { container } = render(
          <RateIcon size={24} icon={['★', '☆']} color="" isCurrent={false} isSelected={false} isHalf={false} />,
        );
        expect(container.querySelector('.t-rate__icon')).toBeInTheDocument();
      });
    });

    describe('color', () => {
      it('single color', () => {
        const { container } = render(
          <RateIcon size={24} icon={[]} color="#ff0000" isCurrent={false} isSelected={true} isHalf={false} />,
        );
        const icon = container.querySelector('.t-rate__icon');
        expect(icon).toHaveStyle('--td-rate-selected-color: #ff0000');
      });

      it('color[array<string>]', () => {
        const { container } = render(
          <RateIcon
            size={24}
            icon={[]}
            color={['#ff0000', '#000000']}
            isCurrent={false}
            isSelected={true}
            isHalf={false}
          />,
        );
        const icon = container.querySelector('.t-rate__icon');
        expect(icon).toHaveStyle('--td-rate-selected-color: #ff0000');
        expect(icon).toHaveStyle('--td-rate-unselected-color: #000000');
      });

      it('color[undefined]', () => {
        const { container } = render(
          <RateIcon size={24} icon={[]} color={undefined} isCurrent={false} isSelected={true} isHalf={false} />,
        );
        const icon = container.querySelector('.t-rate__icon');
        expect(icon).toBeInTheDocument();
      });

      it('empty array', () => {
        const { container } = render(
          <RateIcon size={24} icon={[]} color={[]} isCurrent={false} isSelected={true} isHalf={false} />,
        );
        const icon = container.querySelector('.t-rate__icon');
        expect(icon).toBeInTheDocument();
      });

      it('single item', () => {
        const { container } = render(
          <RateIcon size={24} icon={[]} color={['#ff0000']} isCurrent={false} isSelected={true} isHalf={false} />,
        );
        const icon = container.querySelector('.t-rate__icon');
        expect(icon).toHaveStyle('--td-rate-selected-color: #ff0000');
      });
    });

    describe('size', () => {
      it('positive value', () => {
        const { container } = render(
          <RateIcon size={32} icon={[]} color="" isCurrent={false} isSelected={false} isHalf={false} />,
        );
        const icon = container.querySelector('.t-rate__icon');
        expect(icon).toHaveStyle('font-size: 32px');
      });

      it('zero', () => {
        const { container } = render(
          <RateIcon size={0} icon={[]} color="" isCurrent={false} isSelected={false} isHalf={false} />,
        );
        const icon = container.querySelector('.t-rate__icon');
        expect(icon).toHaveStyle('font-size: 0px');
      });

      it('negative', () => {
        const { container } = render(
          <RateIcon size={-10} icon={[]} color="" isCurrent={false} isSelected={false} isHalf={false} />,
        );
        const icon = container.querySelector('.t-rate__icon');
        expect(icon).toHaveStyle('font-size: -10px');
      });
    });
  });

  describe('events', () => {
    it.each([
      { side: 'left', clientX: 105 },
      { side: 'right', clientX: 115 },
    ])('onClick - $side side', ({ side, clientX }) => {
      const handleClick = vi.fn();
      const { container } = render(
        <RateIcon
          size={24}
          icon={[]}
          color=""
          isCurrent={false}
          isSelected={false}
          isHalf={false}
          onClick={handleClick}
        />,
      );

      const icon = container.querySelector('.t-rate__icon') as Element;
      const rect = {
        x: 100,
        width: 24,
        height: 24,
        y: 100,
        top: 100,
        bottom: 124,
        left: 100,
        right: 124,
        toJSON: () => {},
      };
      const bounds = vi.spyOn(icon, 'getBoundingClientRect').mockReturnValue(rect as DOMRect);

      try {
        fireEvent.click(icon, { clientX });
        expect(handleClick).toHaveBeenCalledWith(side, expect.any(Object));
      } finally {
        bounds.mockRestore();
      }
    });
  });
});
