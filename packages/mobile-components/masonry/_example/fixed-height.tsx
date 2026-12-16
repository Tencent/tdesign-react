import React from 'react';
import { Image, Masonry } from 'tdesign-mobile-react';

import type { MasonryItem } from 'tdesign-mobile-react';

const IMAGE = 'https://tdesign.gtimg.com/mobile/demos/swiper1.png';
const ROW_HEIGHT = 100;

// 每项高度固定
const items: MasonryItem[] = [16 / 9, 1, 3 / 4, 4 / 3, 1, 16 / 9, 3 / 4, 4 / 3].map((ratio, index) => ({
  key: index,
  height: ROW_HEIGHT,
  ratio,
}));

export default function FixedHeightMasonry() {
  return (
    <Masonry
      type="fixed-height"
      gap={8}
      items={items}
      renderItem={(item) => (
        <Image
          className="masonry-demo-image"
          src={IMAGE}
          fit="cover"
          style={{ width: item.height * item.ratio, height: item.height }}
        />
      )}
    />
  );
}
