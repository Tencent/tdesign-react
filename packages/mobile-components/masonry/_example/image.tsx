import React from 'react';
import { Image, Masonry } from 'tdesign-mobile-react';

import type { MasonryItem } from 'tdesign-mobile-react';

const IMAGE = 'https://tdesign.gtimg.com/mobile/demos/swiper1.png';

const items: MasonryItem[] = [
  { key: 1, ratio: '4 / 3' },
  { key: 2, ratio: '3 / 4' },
  { key: 3, ratio: '3 / 4' },
  { key: 4, ratio: '4 / 3' },
];

export default function ImageMasonry() {
  return (
    <Masonry
      gap={8}
      items={items}
      renderItem={(item) => (
        <Image className="masonry-demo-image" src={IMAGE} fit="cover" style={{ aspectRatio: item.ratio }} />
      )}
    />
  );
}
