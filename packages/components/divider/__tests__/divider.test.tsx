import React from 'react';
import { render } from '@tdesign/internal-tests';

import Divider from '../Divider';

import type { TdDividerProps } from '../type';

describe('Divider', () => {
  describe('props', () => {
    (['left', 'right', 'center'] as TdDividerProps['align'][]).forEach((item) => {
      it(`align[${item}]`, () => {
        const { container } = render(<Divider align={item}>Text</Divider>);
        expect(container.firstChild).toHaveClass(`t-divider--with-text-${item}`);
        expect(container).toMatchSnapshot();
      });
    });

    it('dashed[boolean]', () => {
      // dashed default value is false
      const { container: container1 } = render(<Divider></Divider>);
      expect(container1.querySelector(`.${'t-divider--dashed'}`)).toBeFalsy();
      // dashed = true
      const { container: container2 } = render(<Divider dashed={true}></Divider>);
      expect(container2.firstChild).toHaveClass('t-divider--dashed');
      // dashed = false
      const { container: container3 } = render(<Divider dashed={false}></Divider>);
      expect(container3.querySelector(`.${'t-divider--dashed'}`)).toBeFalsy();
    });

    (['horizontal', 'vertical'] as TdDividerProps['layout'][]).forEach((item) => {
      it(`layout[${item}]`, () => {
        const { container } = render(<Divider layout={item}></Divider>);
        expect(container.firstChild).toHaveClass(`t-divider--${item}`);
        expect(container).toMatchSnapshot();
      });
    });

    it('content[TNode] and children[TNode]', () => {
      const text = '腾讯中content';
      const { container: stringContentContainer, getByText } = render(<Divider content={text}></Divider>);
      expect(stringContentContainer.firstChild).toHaveClass(
        't-divider',
        't-divider--horizontal',
        't-divider--with-text',
      );
      expect(getByText(text).textContent).toBe(text);

      const childText = '腾讯中';
      const { container: childrenContainer, getByText: getChildText } = render(<Divider>{childText}</Divider>);
      expect(childrenContainer.firstChild).toHaveClass('t-divider', 't-divider--horizontal', 't-divider--with-text');
      expect(getChildText(childText).textContent).toBe(childText);

      const { container: nodeContainer } = render(
        <Divider content={<span className="custom-node">TNode</span>}></Divider>,
      );
      expect(nodeContainer.querySelector('.custom-node')).toBeTruthy();
      expect(nodeContainer).toMatchSnapshot();
    });

    it.each(['horizontal', 'vertical'] as const)(
      'size[number] - applies numeric zero spacing for %s dividers',
      (layout) => {
        const { container } = render(<Divider layout={layout} size={0} />);
        expect(container.firstElementChild).toHaveStyle({ margin: '0px' });
      },
    );

    it('size[string/number]', () => {
      const text = '腾讯中content';
      const { container: numberHorizontalContainer } = render(<Divider content={text} size={20}></Divider>);
      expect(numberHorizontalContainer.querySelector('.t-divider')).toHaveStyle({ margin: '20px 0' });

      const { container: stringHorizontalContainer } = render(<Divider content={text} size="20px"></Divider>);
      expect(stringHorizontalContainer.querySelector('.t-divider')).toHaveStyle({ margin: '20px 0' });

      const { container: numberVerticalContainer } = render(
        <Divider content={text} size={20} layout="vertical"></Divider>,
      );
      expect(numberVerticalContainer.querySelector('.t-divider')).toHaveStyle({
        margin: '0 20px',
      });
    });
  });

  describe('instanceFunctions', () => {
    it('forwards ref to the divider element', () => {
      const ref = React.createRef<HTMLDivElement>();
      const { container } = render(<Divider ref={ref} />);

      expect(ref.current).toBe(container.firstElementChild);
    });
  });

  describe('scenarios', () => {
    it('preserves custom margins on mount and when size changes', () => {
      const { container, rerender } = render(<Divider size={16} style={{ marginTop: 12, margin: '4px' }} />);
      const divider = container.querySelector('div');
      expect(divider).toHaveStyle({ marginTop: '12px', marginBottom: '4px' });

      const style = { marginLeft: 12, marginBlockStart: 16 };
      rerender(<Divider style={style} />);
      rerender(<Divider size={0} style={style} />);
      expect(divider).toHaveStyle({ marginLeft: '12px', marginBottom: '0px' });
      expect(Array.from(divider.style).at(-1)).toBe('margin-block-start');

      rerender(<Divider style={style} />);
      expect(divider).toHaveStyle({ marginLeft: '12px' });
    });
  });
});
