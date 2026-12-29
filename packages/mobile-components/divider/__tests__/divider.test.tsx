import React from 'react';
import { describe, expect, it, render } from '@tdesign/internal-tests';

import Divider from '../Divider';

describe('Divider', () => {
  describe('props', () => {
    it('align[left/right/center]', () => {
      const aligns = ['left', 'right', 'center'] as const;

      function checkAlign(align: (typeof aligns)[number]) {
        const { container } = render(<Divider align={align}>Text</Divider>);
        expect(container.firstChild).toHaveClass(`t-divider--${align}`);
      }

      aligns.forEach(checkAlign);
    });

    it('layout[horizontal/vertical]', () => {
      const layouts = ['horizontal', 'vertical'] as const;

      function checkLayout(layout: (typeof layouts)[number]) {
        const { container } = render(<Divider layout={layout} />);
        expect(container.firstChild).toHaveClass(`t-divider--${layout}`);
      }

      layouts.forEach(checkLayout);
    });

    it('dashed[boolean]', () => {
      // Test default value (false)
      const { container: container1 } = render(<Divider />);
      expect(container1.firstChild).not.toHaveClass('t-divider--dashed');

      // Test dashed = true
      const { container: container2 } = render(<Divider dashed={true} />);
      expect(container2.firstChild).toHaveClass('t-divider--dashed');

      // Test dashed = false
      const { container: container3 } = render(<Divider dashed={false} />);
      expect(container3.firstChild).not.toHaveClass('t-divider--dashed');
    });

    it('dashed and layout[vertical]', () => {
      const { container } = render(<Divider layout="vertical" dashed={true} />);
      expect(container.firstChild).toHaveClass('t-divider--dashed');
      expect(container).toMatchSnapshot();
    });

    it('align and layout[vertical]', () => {
      const { container } = render(
        <Divider layout="vertical" align="left">
          text
        </Divider>,
      );
      expect(container.firstChild).toHaveClass('t-divider--left');
      expect(container).toMatchSnapshot();
    });

    describe('content', () => {
      it('content[function/string]', () => {
        // Test content as a function
        const { container: container1 } = render(
          <Divider content={() => <span className="custom-node">TNode</span>} />,
        );
        expect(container1.querySelector('.custom-node')).toBeTruthy();
        expect(container1).toMatchSnapshot();

        // Test content as a string
        const { container: container2 } = render(<Divider content="TDesign" />);
        expect(container2.textContent).toBe('TDesign');
        expect(container2).toMatchSnapshot();
      });

      it('takes precedence over children', () => {
        const { container } = render(<Divider content="prop content">TDesign</Divider>);
        expect(container.textContent).toBe('prop content');
      });
    });

    describe('children', () => {
      it('children[string]', () => {
        const { container } = render(<Divider>TDesign</Divider>);
        expect(container).toMatchSnapshot();
      });

      it('children[TNode]', () => {
        const testSlotContentId = 'divider-content-test-slot-id';
        const { container } = render(
          <Divider>
            <span className="custom-node" data-testid={testSlotContentId}>
              TNode
            </span>
          </Divider>,
        );
        expect(container.querySelector('.custom-node')).toBeTruthy();
        expect(container.querySelector(`[data-testid="${testSlotContentId}"]`)).toBeTruthy();
        expect(container).toMatchSnapshot();
      });
    });
  });
});
