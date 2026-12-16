import React from 'react';
import { HeartIcon } from 'tdesign-icons-react';
import { Avatar, Image, Masonry } from 'tdesign-mobile-react';

import type { MasonryItem } from 'tdesign-mobile-react';

const IMAGE = 'https://tdesign.gtimg.com/mobile/demos/swiper1.png';
const AVATAR = 'https://tdesign.gtimg.com/mobile/demos/avatar1.png';
const DESC = '这是一段冗长的文字描述。'.repeat(5);

// 宽度固定为列宽
const items: MasonryItem[] = [
  { key: 1, ratio: '4 / 3' },
  { key: 2, ratio: '3 / 4' },
  { key: 3, ratio: '3 / 4' },
  { key: 4, ratio: '4 / 3' },
];

export default function FixedWidthMasonry() {
  const renderItem = (item: MasonryItem) => (
    <div className="masonry-demo-card">
      <Image className="masonry-demo-card__image" src={IMAGE} fit="cover" style={{ aspectRatio: item.ratio }} />
      <div className="masonry-demo-card__content">
        <p className="masonry-demo-card__desc">{DESC}</p>
        <div className="masonry-demo-card__footer">
          <div className="masonry-demo-card__user">
            <Avatar size="16px" image={AVATAR} />
            <span className="masonry-demo-card__name">SZ家 周边深圳</span>
          </div>
          <div className="masonry-demo-card__like">
            <HeartIcon size="16px" />
            <span>6</span>
          </div>
        </div>
      </div>
    </div>
  );

  return <Masonry type="fixed-width" gap={8} items={items} renderItem={renderItem} />;
}
