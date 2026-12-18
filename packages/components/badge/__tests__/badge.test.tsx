import React from 'react';
import { render } from '@tdesign/internal-tests';

import Badge from '../Badge';

function renderBadge(badge) {
  const { container } = render(badge);
  return container.firstChild;
}

describe('Badge', () => {
  describe('props', () => {
    it('offset[array<string>]', async () => {
      const badge = renderBadge(
        <Badge offset={[1, 2]} count={1}>
          test
        </Badge>,
      );
      expect(badge.lastChild).toHaveStyle({
        right: '1px',
        'margin-top': '2px',
      });
    });

    it('color[string]', async () => {
      expect(renderBadge(<Badge color="red" count={1} />)).toHaveStyle({
        'background-color': 'rgb(255, 0, 0)',
      });
    });

    it('children[TNode] with count', async () => {
      const badge = renderBadge(<Badge count={1}>test</Badge>);
      expect(badge.firstChild.textContent).toBe('test');
      expect(badge.lastChild.textContent).toBe('1');
      expect(badge.lastChild).toHaveClass('t-badge--circle');
      expect(badge.childNodes.length).toBe(2);
    });

    it('shape[round]', async () => {
      expect(
        renderBadge(
          <Badge shape="round" count={1}>
            test
          </Badge>,
        ).lastChild,
      ).toHaveClass('t-badge--round');
    });

    it('dot[boolean]', async () => {
      expect(
        renderBadge(
          <Badge dot count={1}>
            test
          </Badge>,
        ).lastChild,
      ).toHaveClass('t-badge--dot');
    });

    it('size[small]', async () => {
      expect(
        renderBadge(
          <Badge size="small" count={1}>
            test
          </Badge>,
        ).lastChild,
      ).toHaveClass('t-badge--circle', 't-size-s');
    });

    it('count[TNode] without wrapper', async () => {
      expect(renderBadge(<Badge count={1} />)).toHaveClass('t-badge--static', 't-badge--circle');
    });

    it('showZero[boolean]', async () => {
      expect(renderBadge(<Badge />)).toBeNull();
      expect(renderBadge(<Badge showZero count={0} />)).toBeTruthy();
    });

    it('maxCount[number]', async () => {
      expect(renderBadge(<Badge count={100} />)).toHaveTextContent('99+');
      expect(renderBadge(<Badge count={100} maxCount={100} />)).toHaveTextContent('100');
      expect(renderBadge(<Badge count={2} />)).toHaveTextContent('2');
    });
  });

  describe('instanceFunctions', () => {
    it('forwards ref to standalone badge span when no children', () => {
      const ref = React.createRef<HTMLSpanElement>();
      const { container } = render(<Badge count={1} ref={ref} />);
      const standaloneBadge = container.firstChild as HTMLSpanElement;

      expect(ref.current).toBeTruthy();
      expect(ref.current).toBe(standaloneBadge);
      expect(standaloneBadge.tagName).toBe('SPAN');
    });
  });
});
