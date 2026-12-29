import React from 'react';
import { beforeEach, describe, expect, fireEvent, it, render, vi } from '@tdesign/internal-tests';

import { ActionSheetGrid } from '../ActionSheetGrid';

describe('ActionSheetGrid', () => {
  const mockOnSelected = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('props', () => {
    describe('items', () => {
      it('items[array<string>]', () => {
        const items = ['选项一', '选项二', '选项三'];
        const { queryByText } = render(<ActionSheetGrid items={items} onSelected={mockOnSelected} />);

        expect(queryByText('选项一')).toBeInTheDocument();
        expect(queryByText('选项二')).toBeInTheDocument();
        expect(queryByText('选项三')).toBeInTheDocument();
      });

      it('items[array<ActionSheetItem>]', () => {
        const MockIcon = () => <span>Icon</span>;
        const items = [
          { label: '选项一', icon: <MockIcon /> },
          { label: '选项二', badge: { count: 5 } },
        ];
        const { queryByText } = render(<ActionSheetGrid items={items} onSelected={mockOnSelected} />);

        expect(queryByText('选项一')).toBeInTheDocument();
        expect(queryByText('选项二')).toBeInTheDocument();
      });

      it('empty array', () => {
        const { container } = render(<ActionSheetGrid items={[]} onSelected={mockOnSelected} />);

        expect(container.querySelector('.t-action-sheet__grid')).toBeInTheDocument();
      });

      it('omitted', () => {
        const { container } = render(<ActionSheetGrid onSelected={mockOnSelected} />);

        expect(container.querySelector('.t-action-sheet__grid')).toBeInTheDocument();
      });
    });

    describe('count', () => {
      it('limits items per page', () => {
        const items = Array.from({ length: 10 }, (_, i) => `选项${i + 1}`);
        const { container } = render(<ActionSheetGrid items={items} count={4} onSelected={mockOnSelected} />);
        const pages = container.querySelectorAll('.t-grid');
        expect(pages).toHaveLength(3);
        expect(Array.from(pages, (page) => page.querySelectorAll('.t-grid-item').length)).toEqual([4, 4, 2]);
      });

      it('default page size', () => {
        const items = Array.from({ length: 10 }, (_, i) => `选项${i + 1}`);
        const { queryByText } = render(<ActionSheetGrid items={items} onSelected={mockOnSelected} />);

        expect(queryByText('选项1')).toBeInTheDocument();
        expect(queryByText('选项10')).toBeInTheDocument();
      });

      it('paginates overflowing items', () => {
        const items = Array.from({ length: 20 }, (_, i) => `选项${i + 1}`);
        const { container } = render(<ActionSheetGrid items={items} count={8} onSelected={mockOnSelected} />);

        const grid = container.querySelector('.t-action-sheet__grid');
        expect(grid).toHaveClass('t-action-sheet__grid--swiper');
        expect(grid).toHaveClass('t-action-sheet__dots');
      });

      it('hides pagination for a single page', () => {
        const items = Array.from({ length: 4 }, (_, i) => `选项${i + 1}`);
        const { container } = render(<ActionSheetGrid items={items} count={8} onSelected={mockOnSelected} />);

        const grid = container.querySelector('.t-action-sheet__grid');
        expect(grid).not.toHaveClass('t-action-sheet__grid--swiper');
        expect(grid).not.toHaveClass('t-action-sheet__dots');
      });
    });
  });

  describe('events', () => {
    describe('onSelected', () => {
      it('item index', () => {
        const items = ['选项一', '选项二', '选项三'];
        const { container } = render(<ActionSheetGrid items={items} onSelected={mockOnSelected} />);

        // Find grid items and click them
        const gridItems = container.querySelectorAll('.t-grid-item');
        if (gridItems.length > 0) {
          fireEvent.click(gridItems[0]);
          expect(mockOnSelected).toHaveBeenCalledWith(0);
        }
      });

      it('missing callback', () => {
        const items = ['选项一'];
        const { container } = render(<ActionSheetGrid items={items} />);

        expect(() => {
          const gridItem = container.querySelector('.t-grid-item');
          if (gridItem) {
            fireEvent.click(gridItem);
          }
        }).not.toThrow();
      });
    });
  });
});
