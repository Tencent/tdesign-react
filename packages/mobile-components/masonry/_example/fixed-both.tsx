import React from 'react';
import { Image, Masonry } from 'tdesign-mobile-react';

import type { MasonryItem } from 'tdesign-mobile-react';

const IMAGE = 'https://tdesign.gtimg.com/mobile/demos/swiper1.png';
const items: MasonryItem[] = [
  { key: 1, height: 126 },
  { key: 2, height: 224 },
  { key: 3, height: 168 },
  { key: 4, height: 126 },
  { key: 5, height: 224 },
  { key: 6, height: 168 },
];

export default function FixedBothMasonry() {
  return (
    <Masonry
      type="fixed-both"
      gap={8}
      items={items}
      renderItem={() => <Image className="masonry-demo-image" src={IMAGE} fit="cover" style={{ height: '100%' }} />}
    />
  );
}
