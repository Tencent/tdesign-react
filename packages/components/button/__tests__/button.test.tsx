import React from 'react';
import { fireEvent, render, vi } from '@tdesign/internal-tests';

import { Button } from '..';

import type { TdButtonProps } from '../type';

describe('Button', () => {
  describe('props', () => {
    it('block[boolean]', () => {
      const { container: container1 } = render(<Button>Text</Button>);
      expect(container1.querySelector(`.${'t-size-full-width'}`)).toBeFalsy();

      const { container: container2 } = render(<Button block={true}>Text</Button>);
      expect(container2.firstChild).toHaveClass('t-size-full-width');
      expect(container2).toMatchSnapshot();

      const { container: container3 } = render(<Button block={false}>Text</Button>);
      expect(container3.querySelector(`.${'t-size-full-width'}`)).toBeFalsy();
      expect(container3).toMatchSnapshot();
    });

    it('disabled[boolean]', () => {
      const { container: container1 } = render(<Button>Text</Button>);
      expect(container1.querySelector(`.${'t-is-disabled'}`)).toBeFalsy();

      const { container: container2 } = render(<Button disabled={true}>Text</Button>);
      expect(container2.firstChild).toHaveClass('t-is-disabled');
      expect(container2).toMatchSnapshot();

      const { container: container3 } = render(<Button disabled={false}>Text</Button>);
      expect(container3.querySelector(`.${'t-is-disabled'}`)).toBeFalsy();
      expect(container3).toMatchSnapshot();
    });

    it('ghost[boolean]', () => {
      const { container: container1 } = render(<Button>Text</Button>);
      expect(container1.querySelector(`.${'t-button--ghost'}`)).toBeFalsy();

      const { container: container2 } = render(<Button ghost={true}>Text</Button>);
      expect(container2.firstChild).toHaveClass('t-button--ghost');
      expect(container2).toMatchSnapshot();

      const { container: container3 } = render(<Button ghost={false}>Text</Button>);
      expect(container3.querySelector(`.${'t-button--ghost'}`)).toBeFalsy();
      expect(container3).toMatchSnapshot();
    });

    describe('href', () => {
      it('href[string]', () => {
        const { container } = render(<Button href="https://tdesign.tencent.com/">Text</Button>);
        expect((container.firstChild as HTMLElement).getAttribute('href')).toBe('https://tdesign.tencent.com/');
        expect(container).toMatchSnapshot();
      });

      it('href[string] and tag[a] and disabled[boolean] and loading[boolean]', () => {
        const cases = [
          { href: 'https://tdesign.tencent.com/', loading: true },
          { href: 'https://tdesign.tencent.com/', disabled: true },
          {
            tag: 'a' as const,
            href: 'https://tdesign.tencent.com/',
            loading: true,
          },
          {
            tag: 'a' as const,
            href: 'https://tdesign.tencent.com/',
            disabled: true,
          },
        ];

        cases.forEach((props) => {
          const { container } = render(<Button {...props}>Text</Button>);
          expect((container.firstChild as HTMLElement).tagName).not.toBe('A');
        });
      });

      it('tag[button] and disabled[boolean]', () => {
        const { container } = render(
          <Button tag="button" disabled>
            Text
          </Button>,
        );
        const root = container.firstChild as HTMLElement;
        expect(root.tagName).toBe('BUTTON');
        expect(root.hasAttribute('disabled')).toBe(true);
      });
    });

    it('loading[boolean]', () => {
      const { container: container1 } = render(<Button>Text</Button>);
      expect(container1.querySelector(`.${'t-is-loading'}`)).toBeFalsy();
      expect(container1.querySelector('.t-loading')).toBeFalsy();

      const { container: container2 } = render(<Button loading={true}>Text</Button>);
      expect(container2.firstChild).toHaveClass('t-is-loading');
      expect(container2.querySelector('.t-loading')).toBeTruthy();
      expect(container2).toMatchSnapshot();

      const { container: container3 } = render(<Button loading={false}>Text</Button>);
      expect(container3.querySelector(`.${'t-is-loading'}`)).toBeFalsy();
      expect(container3.querySelector('.t-loading')).toBeFalsy();
      expect(container3).toMatchSnapshot();
    });

    const shapeClassNameList: Array<string | Record<string, boolean>> = [
      { 't-button--shape-rectangle': false },
      't-button--shape-square',
      't-button--shape-round',
      't-button--shape-circle',
    ];
    (['rectangle', 'square', 'round', 'circle'] as TdButtonProps['shape'][]).forEach((item, index) => {
      it(`shape[${item}]`, () => {
        const { container } = render(<Button shape={item}>Text</Button>);
        if (typeof shapeClassNameList[index] === 'string') {
          expect(container.firstChild).toHaveClass(shapeClassNameList[index]);
        } else if (typeof shapeClassNameList[index] === 'object') {
          const classNameKey = Object.keys(shapeClassNameList[index])[0];
          expect(container.querySelector(`.${classNameKey}`)).toBeFalsy();
        }
        expect(container).toMatchSnapshot();
      });
    });

    const sizeClassNameList: Array<string | Record<string, boolean>> = ['t-size-s', { 't-size-m': false }, 't-size-l'];
    (['small', 'medium', 'large'] as TdButtonProps['size'][]).forEach((item, index) => {
      it(`size[${item}]`, () => {
        const { container } = render(<Button size={item}>Text</Button>);
        if (typeof sizeClassNameList[index] === 'string') {
          expect(container.firstChild).toHaveClass(sizeClassNameList[index]);
        } else if (typeof sizeClassNameList[index] === 'object') {
          const classNameKey = Object.keys(sizeClassNameList[index])[0];
          expect(container.querySelector(`.${classNameKey}`)).toBeFalsy();
        }
        expect(container).toMatchSnapshot();
      });
    });

    const tagExpectedDom = ['button', 'a', 'div'];
    (['button', 'a', 'div'] as TdButtonProps['tag'][]).forEach((item, index) => {
      it(`tag[${item}]`, () => {
        const { container } = render(<Button tag={item}>Text</Button>);
        expect(container.querySelector(tagExpectedDom[index])).toBeTruthy();
        expect(container).toMatchSnapshot();
      });
    });

    (['default', 'primary', 'danger', 'warning', 'success'] as TdButtonProps['theme'][]).forEach((item) => {
      it(`theme[${item}]`, () => {
        const { container } = render(<Button theme={item}>Text</Button>);
        expect(container.firstChild).toHaveClass(`t-button--theme-${item}`);
        expect(container).toMatchSnapshot();
      });
    });

    const attributeValues = ['submit', 'reset', 'button'];
    (['submit', 'reset', 'button'] as TdButtonProps['type'][]).forEach((item, index) => {
      it(`type[${item}]`, () => {
        const { container } = render(<Button type={item}></Button>);
        expect((container.firstChild as HTMLElement).getAttribute('type')).toBe(attributeValues[index]);
      });
    });

    (['base', 'outline', 'dashed', 'text'] as TdButtonProps['variant'][]).forEach((item) => {
      it(`variant[${item}]`, () => {
        const { container } = render(<Button variant={item}>Text</Button>);
        expect(container.firstChild).toHaveClass(`t-button--variant-${item}`);
        expect(container).toMatchSnapshot();
      });
    });

    it('content[TNode] and children[TNode]', () => {
      const node = <span className="custom-node">TNode</span>;
      const contentWrapper = render(<Button content={node} />);
      const childrenWrapper = render(<Button>{node}</Button>);

      [contentWrapper, childrenWrapper].forEach(({ container }) => {
        expect(container.querySelector('.custom-node')).toBeTruthy();
        expect(container).toMatchSnapshot();
      });
    });

    it('icon[TNode]', () => {
      const { container } = render(<Button icon={<span className="custom-node">TNode</span>}>Text</Button>);
      expect(container.querySelector('.custom-node')).toBeTruthy();
    });

    it('suffix[TNode]', () => {
      const { container } = render(<Button suffix={<span className="custom-node">TNode</span>}>Text</Button>);
      expect(container.querySelector('.custom-node')).toBeTruthy();
    });
  });

  describe('events', () => {
    it('onClick', () => {
      const fn = vi.fn();
      const { container } = render(<Button onClick={fn}></Button>);
      fireEvent.click(container.firstChild);
      expect(fn).toHaveBeenCalled();
      expect(fn.mock.calls[0][0].stopPropagation).toBeTruthy();
      expect(fn.mock.calls[0][0].type).toBe('click');
    });
  });
});
