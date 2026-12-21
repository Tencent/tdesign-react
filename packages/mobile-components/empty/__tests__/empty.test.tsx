import React from 'react';
import { describe, expect, it, render, screen } from '@tdesign/internal-tests';

import Empty from '../Empty';

describe('Empty', () => {
  describe('props', () => {
    it('image[TNode] - without prop', () => {
      render(<Empty />);
      expect(document.querySelector('.t-empty')).toBeInTheDocument();
    });

    it('description[TNode]', () => {
      const description = 'No data found';
      render(<Empty description={description} />);
      expect(screen.getByText(description)).toBeInTheDocument();
    });

    it('action[TElement]', () => {
      const action = <button>Reload</button>;
      render(<Empty action={action} />);
      expect(screen.getByRole('button', { name: 'Reload' })).toBeInTheDocument();
    });

    it('image[TNode]', () => {
      const image = 'path/to/image.png';
      render(<Empty image={image} />);
      expect(screen.getByRole('img')).toHaveAttribute('src', image);
    });

    it('image[TNode] - ReactNode', () => {
      const image = <div>Image</div>;
      render(<Empty image={image} />);
      expect(screen.getByText('Image')).toBeInTheDocument();
    });

    it('icon[TNode]', () => {
      const icon = <div>Icon</div>;
      render(<Empty icon={icon} />);
      expect(screen.getByText('Icon')).toBeInTheDocument();
    });
  });
});
