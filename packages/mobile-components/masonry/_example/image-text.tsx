import React from 'react';
import { Image, Masonry, Swiper } from 'tdesign-mobile-react';

import type { MasonryItem } from 'tdesign-mobile-react';

const IMAGE = 'https://tdesign.gtimg.com/mobile/demos/swiper1.png';
const SWIPER_IMAGES = [
  'https://tdesign.gtimg.com/mobile/demos/swiper1.png',
  'https://tdesign.gtimg.com/mobile/demos/swiper2.png',
  'https://tdesign.gtimg.com/mobile/demos/swiper1.png',
  'https://tdesign.gtimg.com/mobile/demos/swiper2.png',
  'https://tdesign.gtimg.com/mobile/demos/swiper1.png',
  'https://tdesign.gtimg.com/mobile/demos/swiper2.png',
];

const items: MasonryItem[] = [
  { key: 1, title: '标题名称', subtitle: '这是一段辅助信息' },
  { key: 2, swiper: true },
  { key: 3, title: '标题名称', subtitle: '这是一段辅助信息' },
  { key: 4, title: '标题名称', subtitle: '这是一段辅助信息' },
];

export default function ImageTextMasonry() {
  const renderItem = (item: MasonryItem) => {
    if (item.swiper) {
      return (
        <div className="masonry-demo-cover">
          <Swiper height="100%" autoplay loop navigation={{ type: 'dots-bar' }}>
            {SWIPER_IMAGES.map((src, index) => (
              <Swiper.SwiperItem key={index}>
                <Image className="masonry-demo-cover__image" src={src} fit="cover" />
              </Swiper.SwiperItem>
            ))}
          </Swiper>
        </div>
      );
    }
    return (
      <div className="masonry-demo-cover">
        <Image className="masonry-demo-cover__image" src={IMAGE} fit="cover" />
        <div className="masonry-demo-cover__text">
          <span className="masonry-demo-cover__title">{item.title}</span>
          <span className="masonry-demo-cover__subtitle">{item.subtitle}</span>
        </div>
      </div>
    );
  };

  return <Masonry gap={8} items={items} renderItem={renderItem} />;
}
