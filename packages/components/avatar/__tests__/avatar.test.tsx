import React from 'react';
import { render, simulateImageEvent, vi } from '@tdesign/internal-tests';

import { Avatar } from '..';

const imageSrc = 'https://tdesign.gtimg.com/site/avatar.jpg';
const imageAlt = 'test-avatar';
const customNode = <span className="custom-node">TNode</span>;

describe('Avatar', () => {
  describe('props', () => {
    it('image[string] and alt[string]', () => {
      const { getByAltText } = render(<Avatar image={imageSrc} alt={imageAlt} />);
      expect(getByAltText(imageAlt)).toHaveAttribute('src', imageSrc);
    });

    it('hideOnLoadFailed', () => {
      const { getByRole, getByText, queryByRole } = render(
        <Avatar image={imageSrc} hideOnLoadFailed>
          Fallback
        </Avatar>,
      );

      simulateImageEvent(getByRole('img'), 'error');

      expect(queryByRole('img')).not.toBeInTheDocument();
      expect(getByText('Fallback')).toBeInTheDocument();
    });

    it('content and children', () => {
      const contentWrapper = render(<Avatar content={customNode} />);
      const childrenWrapper = render(<Avatar>{customNode}</Avatar>);

      [contentWrapper, childrenWrapper].forEach(({ container }) => {
        expect(container.querySelector('.custom-node')).toHaveTextContent('TNode');
        expect(container).toMatchSnapshot();
      });
    });

    it('icon[TNode]', () => {
      const { container } = render(<Avatar icon={customNode} />);
      expect(container.firstChild).toHaveClass('t-avatar__icon');
      expect(container.querySelector('.custom-node')).toHaveTextContent('TNode');
    });

    describe('shape', () => {
      it('shape[round] and size[string]', () => {
        const { container } = render(<Avatar shape="round" size="28px" />);
        expect(container.firstChild).toHaveClass('t-avatar--round');
        expect(container.firstChild).toHaveStyle({
          width: '28px',
          height: '28px',
        });
      });

      it.each(['circle', 'round'] as const)('shape[%s]', (shape) => {
        const { container } = render(<Avatar shape={shape} />);
        expect(container.firstChild).toHaveClass(`t-avatar--${shape}`);
        expect(container).toMatchSnapshot();
      });
    });

    describe('size', () => {
      it('size[string]', () => {
        const { container } = render(<Avatar size="120px" />);
        expect(container.firstChild).toHaveStyle({
          width: '120px',
          height: '120px',
          fontSize: '60px',
        });
      });

      it('size[string] and image[string]', () => {
        const { container, getByRole } = render(<Avatar image={imageSrc} size="50px" />);
        expect(getByRole('img')).toHaveAttribute('src', imageSrc);
        expect(container.querySelector('.t-image__wrapper')).toHaveStyle({
          width: '50px',
          height: '50px',
        });
      });

      it.each([
        ['small', 't-size-s'],
        ['medium', 't-size-m'],
        ['large', 't-size-l'],
      ])('size[%s]', (size, className) => {
        const { container } = render(<Avatar size={size} />);
        expect(container.firstChild).toHaveClass(className);
      });
    });
  });

  describe('events', () => {
    it.each([
      ['without alt', undefined],
      ['with alt', imageAlt],
    ])('onError - %s', (_, alt) => {
      const onError = vi.fn();
      const { getByRole } = render(<Avatar image={imageSrc} alt={alt} onError={onError} />);

      simulateImageEvent(getByRole('img'), 'error');

      expect(onError).toHaveBeenCalledTimes(1);
      expect(onError).toHaveBeenCalledWith({
        e: expect.objectContaining({ type: 'error' }),
      });
    });
  });
});
