import React from 'react';
import { fireEvent, render } from '@tdesign/internal-tests';

import Swiper from '../index';

const { SwiperItem } = Swiper;

describe('Swiper', () => {
  describe('props', () => {
    it('children[TNode] - default', async () => {
      const { container } = render(<Swiper></Swiper>);
      expect(container.querySelectorAll('.t-swiper')).toHaveLength(1);
    });
  });

  describe('scenarios', () => {
    it('navigation, loop and autoplay coordinate slide indicator interactions', async () => {
      const TestView = () => (
        <>
          <Swiper
            autoplay={false}
            loop
            navigation={{
              showSlideBtn: 'hover',
            }}
          >
            <SwiperItem>
              <div className="demo-item">1</div>
            </SwiperItem>
            <SwiperItem>
              <div className="demo-item">2</div>
            </SwiperItem>
            <SwiperItem>
              <div className="demo-item">3</div>
            </SwiperItem>
          </Swiper>
        </>
      );

      render(<TestView />);
      expect(document.querySelector('.t-swiper__container')).not.toBeNull();
      expect(document.querySelectorAll('.t-swiper__navigation-item').length).toBe(3);

      fireEvent.click(document.querySelectorAll('.t-swiper__navigation-item')[1]);
      fireEvent.mouseEnter(document.querySelectorAll('.t-swiper__navigation-item')[1]);
      fireEvent.mouseLeave(document.querySelectorAll('.t-swiper__navigation-item')[1]);
      expect(document.querySelectorAll('.t-swiper__navigation-item')[1].classList.contains('t-is-active')).toBeTruthy();
    });

    it('loop and arrow controls coordinate slide translation', async () => {
      const TestView = () => (
        <>
          <Swiper loop>
            <SwiperItem>
              <div className="demo-item">1</div>
            </SwiperItem>
            <SwiperItem>
              <div className="demo-item">2</div>
            </SwiperItem>
            <SwiperItem>
              <div className="demo-item">3</div>
            </SwiperItem>
          </Swiper>
        </>
      );

      render(<TestView />);
      expect(document.querySelector('.t-swiper__arrow-left')).not.toBeNull();
      expect(document.querySelector('.t-swiper__arrow-right')).not.toBeNull();
      expect(document.querySelector('.t-swiper__container')).not.toBeNull();

      fireEvent.click(document.querySelector('.t-swiper__arrow-right'));
      expect(document.querySelector('.t-swiper__container')?.getAttribute('style')).toBe(
        '-webkit-transform: translate3d(-200%, 0px, 0px); transform: translate3d(-200%, 0px, 0px); transition: transform 0.3s ease;',
      );
      fireEvent.click(document.querySelector('.t-swiper__arrow-left'));
    });
  });
});
