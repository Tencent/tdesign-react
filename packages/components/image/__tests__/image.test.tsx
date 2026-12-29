import React from 'react';
import {
  fireEvent,
  mockDelay,
  mockIntersectionObserver,
  normalizeIconMaskIds,
  render,
  simulateImageEvent,
  vi,
} from '@tdesign/internal-tests';

import Space from '../../space';
import { Image } from '..';

import type { TdImageProps } from '../type';

function getOverlayImageMount(props?: Partial<TdImageProps>) {
  return render(
    <Image
      src="https://tdesign.gtimg.com/demo/demo-image-1.png"
      overlayContent={<div className="custom-preview-node">预览</div>}
      {...props}
    />,
  );
}

describe('Image', () => {
  describe('props', () => {
    const positionClassNameMap = {
      top: 't-image--position-top',
      bottom: 't-image--position-bottom',
      left: 't-image--position-left',
      right: 't-image--position-right',
      center: 't-image--position-center',
    };

    it('alt', () => {
      const wrapper = render(<Image alt="text image load failed" src="https://www.error.img.com" />);
      const container = wrapper.container.querySelector('img');
      expect(container.getAttribute('alt')).toBe('text image load failed');
    });

    it('srcset', () => {
      const { container } = render(
        <Image
          srcset={{
            'image/avif': 'https://tdesign.gtimg.com/img/tdesign-image.avif',
            'image/webp': 'https://tdesign.gtimg.com/img/tdesign-image.webp',
          }}
        />,
      );
      const domWrapper = container.querySelector('picture > source');
      expect(domWrapper.getAttribute('srcset')).toBe('https://tdesign.gtimg.com/img/tdesign-image.avif');
      const domWrapper1 = container.querySelector('picture > source:nth-child(2)');
      expect(domWrapper1.getAttribute('srcset')).toBe('https://tdesign.gtimg.com/img/tdesign-image.webp');
    });

    it('error - content', () => {
      const { container } = render(
        <Image error={<span className="custom-node">TNode</span>} src="https://this.is.an.error.img.com" />,
      );
      const imgDom = container.querySelector('img');
      simulateImageEvent(imgDom, 'error');
      expect(container.querySelector('.custom-node')).toBeTruthy();
    });

    it('loading', () => {
      const { container } = render(<Image loading={<span className="custom-node">TNode</span>} />);
      expect(container.querySelector('.custom-node')).toBeTruthy();
      expect(container).toMatchSnapshot();
    });

    it('overlayContent', () => {
      const { container } = render(<Image overlayContent={<span className="custom-node">TNode</span>} />);
      expect(container.querySelector('.custom-node')).toBeTruthy();
      expect(container.querySelector('.t-image__overlay-content')).toBeTruthy();
      normalizeIconMaskIds(container);
      expect(container).toMatchSnapshot();
    });

    it('placeholder', () => {
      const { container } = render(<Image placeholder={<span className="custom-node">TNode</span>} />);
      expect(container.querySelector('.custom-node')).toBeTruthy();
      normalizeIconMaskIds(container);
      expect(container).toMatchSnapshot();
    });

    it('overlayTrigger[hover]', async () => {
      const { container } = getOverlayImageMount({
        overlayTrigger: 'hover',
        src: 'https://tdesign.gtimg.com/demo/demo-image-1.png',
      });
      fireEvent.mouseEnter(container.querySelector('.t-image__wrapper'));
      await mockDelay();
      expect(container.querySelector('.t-image__overlay-content')).toBeTruthy();
      expect(container.querySelector('.t-image__overlay-content--hidden')).toBeFalsy();
      fireEvent.mouseLeave(container.querySelector('.t-image__wrapper'));
      await mockDelay();
      expect(container.querySelector('.t-image__overlay-content--hidden')).toBeTruthy();
    });

    it('lazy[boolean]', () => {
      (document.body as HTMLElement & { height?: number }).height = 250;
      const win = window as Window & { observeCallbackhasCalled?: boolean };
      win.observeCallbackhasCalled = false;
      const observe = (element: Element, callback: (entries: Array<{ isIntersecting: boolean }>) => void) => {
        element.parentNode.parentNode.addEventListener('scroll', () => {
          if (win.observeCallbackhasCalled) {
            callback([{ isIntersecting: false }]);
          } else {
            win.observeCallbackhasCalled = true;
            callback([{ isIntersecting: true }]);
          }
        });
      };
      mockIntersectionObserver({}, { observe });

      const { container } = render(
        <Space
          style={{
            height: 240,
            width: 240,
            overflow: 'hidden',
            overflowY: 'scroll',
            paddingTop: 500,
          }}
        >
          {Array.from({ length: 16 }).map((_, index) => (
            <Image
              key={index}
              src="https://tdesign.gtimg.com/demo/demo-image-1.png"
              style={{ width: 230, height: 120 }}
              lazy
            />
          ))}
        </Space>,
      );

      const spaceElement = container.querySelector('.t-space');
      fireEvent.scroll(spaceElement, { target: { scrollY: 400 } });
      expect(spaceElement.firstElementChild?.querySelector('img')).not.toBeNull();
      expect(spaceElement.lastElementChild?.querySelector('img')).toBeNull();
    });

    ['contain', 'cover', 'fill', 'none', 'scale-down'].forEach((item) => {
      it(`fit[${item}]`, () => {
        const wrapper = render(<Image fit={item as TdImageProps['fit']} />);
        const container = wrapper.container.querySelector('.t-image');
        expect(container).toHaveClass(`t-image--fit-${item}`);
        expect(container).toMatchSnapshot();
      });
    });

    Object.entries(positionClassNameMap).forEach(([enumValue, expectedClassName]) => {
      it(`position[${enumValue}]`, () => {
        const wrapper = render(<Image position={enumValue as TdImageProps['position']} />);
        const container = wrapper.container.querySelector('.t-image');
        expect(container).toHaveClass(expectedClassName);
      });
    });

    ['circle', 'round', 'square'].forEach((item) => {
      it(`shape[${item}]`, () => {
        const wrapper = render(<Image shape={item as TdImageProps['shape']} />);
        const container = wrapper.container.querySelector('.t-image__wrapper');
        expect(container).toHaveClass(`t-image__wrapper--shape-${item}`);
      });
    });

    describe('gallery', () => {
      it('gallery[boolean]', () => {
        const { container: container1 } = render(<Image />);
        expect(container1.querySelector('.t-image__wrapper--gallery')).toBeFalsy();
        const { container: container2 } = render(<Image gallery={true} />);
        expect(container2.firstChild).toHaveClass('t-image__wrapper--gallery');
        const { container: container3 } = render(<Image gallery={false} />);
        expect(container3.querySelector('.t-image__wrapper--gallery')).toBeFalsy();
      });

      it('shadow', () => {
        const { container } = render(<Image gallery={true} />);
        expect(container.querySelector('.t-image__gallery-shadow')).toBeTruthy();
      });
    });
  });

  describe('events', () => {
    it('error', () => {
      const onErrorFn = vi.fn();
      const { container } = render(<Image src="https://load-failed-img.png" onError={onErrorFn} />);
      const imgDom = container.querySelector('img');
      simulateImageEvent(imgDom, 'error');
      expect(container.querySelector('.t-image__error')).toBeTruthy();
      expect(container.querySelector('.t-icon-image-error')).toBeTruthy();
      expect(onErrorFn).toHaveBeenCalled();
      expect(onErrorFn.mock.calls[0][0].e.type).toBe('error');
    });

    it('load', () => {
      const onLoadFn1 = vi.fn();
      const { container } = render(<Image src="https://tdesign.gtimg.com/demo/demo-image-1.png" onLoad={onLoadFn1} />);

      const imgDom1 = container.querySelector('img');
      simulateImageEvent(imgDom1, 'load');
      expect(onLoadFn1).toHaveBeenCalled();
      expect(onLoadFn1.mock.calls[0][0].e.type).toBe('load');
    });
  });
});
