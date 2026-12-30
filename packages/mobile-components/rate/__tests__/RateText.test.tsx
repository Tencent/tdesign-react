import React from 'react';
import { describe, expect, it, render, screen } from '@tdesign/internal-tests';

import { RateText } from '../RateText';

describe('RateText', () => {
  describe('props', () => {
    describe('value', () => {
      it('active for positive values', () => {
        const { container } = render(<RateText value={3} texts={undefined} />);
        const text = container.querySelector('.t-rate__text');
        expect(text).toHaveClass('t-rate__text--active');
      });

      it('inactive for zero', () => {
        const { container } = render(<RateText value={0} texts={undefined} />);
        const text = container.querySelector('.t-rate__text');
        expect(text).not.toHaveClass('t-rate__text--active');
      });

      it('matching text', () => {
        render(<RateText value={3} texts={undefined} />);
        expect(screen.getByText('3 分')).toBeInTheDocument();
      });

      it('zero', () => {
        render(<RateText value={0} texts={undefined} />);
        expect(screen.getByText('未评分')).toBeInTheDocument();
      });

      it('array boundary', () => {
        const texts = ['很差', '差', '一般', '好', '很好'];
        render(<RateText value={5} texts={texts} />);
        expect(screen.getByText('很好')).toBeInTheDocument();
      });

      it('first entry', () => {
        const texts = ['很差', '差', '一般', '好', '很好'];
        render(<RateText value={1} texts={texts} />);
        expect(screen.getByText('很差')).toBeInTheDocument();
      });

      it('zero with supplied texts', () => {
        const texts = ['很差', '差', '一般', '好', '很好'];
        render(<RateText value={0} texts={texts} />);
        expect(screen.getByText('未评分')).toBeInTheDocument();
      });

      it('negative number', () => {
        render(<RateText value={-1} texts={undefined} />);
        expect(screen.getByText('-1 分')).toBeInTheDocument();
      });

      it('above range', () => {
        render(<RateText value={100} texts={undefined} />);
        expect(screen.getByText('100 分')).toBeInTheDocument();
      });

      it('fractional number', () => {
        render(<RateText value={2.5} texts={undefined} />);
        expect(screen.getByText('2.5 分')).toBeInTheDocument();
      });
    });

    describe('texts', () => {
      it('matching entries', () => {
        const texts = ['很差', '差', '一般', '好', '很好'];
        render(<RateText value={3} texts={texts} />);
        expect(screen.getByText('一般')).toBeInTheDocument();
      });

      it('shorter than value', () => {
        const texts = ['很差', '差'];
        render(<RateText value={5} texts={texts} />);
        expect(screen.getByText('5 分')).toBeInTheDocument();
      });

      it('empty array', () => {
        render(<RateText value={3} texts={[]} />);
        expect(screen.getByText('3 分')).toBeInTheDocument();
      });

      it('undefined', () => {
        render(<RateText value={3} texts={undefined} />);
        expect(screen.getByText('3 分')).toBeInTheDocument();
      });

      it('null', () => {
        render(<RateText value={3} texts={null as any} />);
        expect(screen.getByText('3 分')).toBeInTheDocument();
      });

      it('string instead of array', () => {
        render(<RateText value={3} texts={'test' as any} />);
        expect(screen.getByText('3 分')).toBeInTheDocument();
      });

      it('empty string', () => {
        const texts = ['很差', '', '一般', '好', '很好'];
        render(<RateText value={2} texts={texts} />);
        expect(screen.getByText('2 分')).toBeInTheDocument();
      });

      it('contains null', () => {
        const texts = ['很差', null as any, '一般', '好', '很好'];
        render(<RateText value={2} texts={texts} />);
        expect(screen.getByText('2 分')).toBeInTheDocument();
      });

      it('contains undefined', () => {
        const texts = ['很差', undefined as any, '一般', '好', '很好'];
        render(<RateText value={2} texts={texts} />);
        expect(screen.getByText('2 分')).toBeInTheDocument();
      });

      it('single element', () => {
        const texts = ['only one'];
        render(<RateText value={3} texts={texts} />);
        expect(screen.getByText('3 分')).toBeInTheDocument();
      });

      it('exact index match', () => {
        const texts = ['1分', '2分', '3分'];
        render(<RateText value={2} texts={texts} />);
        expect(screen.getByText('2分')).toBeInTheDocument();
      });
    });
  });
});
