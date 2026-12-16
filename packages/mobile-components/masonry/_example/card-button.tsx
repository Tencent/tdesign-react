import React from 'react';
import { Image, Link, Masonry } from 'tdesign-mobile-react';

import type { MasonryItem } from 'tdesign-mobile-react';

const IMAGE = 'https://tdesign.gtimg.com/mobile/demos/swiper1.png';
const KEYWORDS = ['figma组件库', 'figma组件库', 'figma组件示例', 'figma组件规范'];

const items: MasonryItem[] = [
  { key: 'image-1', ratio: '5 / 4' },
  { key: 'image-2', ratio: '3 / 4' },
  { key: 'search', type: 'search' },
  { key: 'image-3', ratio: '4 / 3' },
];

export default function CardButtonMasonry() {
  const renderItem = (item: MasonryItem) => {
    if (item.type === 'search') {
      return (
        <div className="masonry-demo-search">
          <p className="masonry-demo-search__title">相关搜索</p>
          {KEYWORDS.map((keyword, index) => (
            <div key={index} className="masonry-demo-search__item">
              <Link size="small" content={keyword} />
            </div>
          ))}
        </div>
      );
    }
    return <Image className="masonry-demo-image" src={IMAGE} fit="cover" style={{ aspectRatio: item.ratio }} />;
  };

  return <Masonry gap={8} items={items} renderItem={renderItem} />;
}
