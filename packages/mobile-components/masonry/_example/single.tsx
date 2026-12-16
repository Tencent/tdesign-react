import React from 'react';
import { HeartIcon } from 'tdesign-icons-react';
import { Avatar, Image, Masonry } from 'tdesign-mobile-react';

import type { MasonryItem } from 'tdesign-mobile-react';

const IMAGE = 'https://tdesign.gtimg.com/mobile/demos/swiper1.png';
const AVATAR = 'https://tdesign.gtimg.com/mobile/demos/avatar1.png';
const DESC = '这是一段冗长的文字描述。'.repeat(5);

const items: MasonryItem[] = Array.from({ length: 2 }, (_, index) => ({
  key: index,
}));

export default function SingleMasonry() {
  const renderItem = () => (
    <div className="masonry-demo-card">
      <Image className="masonry-demo-card__image" src={IMAGE} fit="cover" style={{ aspectRatio: '4 / 3' }} />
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

  return <Masonry column={1} gap={8} items={items} renderItem={renderItem} />;
}
