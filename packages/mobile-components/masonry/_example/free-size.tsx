import React from 'react';
import { Image, Masonry } from 'tdesign-mobile-react';

import type { MasonryItem } from 'tdesign-mobile-react';

const IMAGE = 'https://tdesign.gtimg.com/mobile/demos/swiper1.png';

const items: MasonryItem[] = [
  { key: 1, width: 686, height: 386 },
  { key: 2, width: 300, height: 400 },
  { key: 3, width: 400, height: 400 },
  { key: 4, width: 300, height: 500 },
  { key: 5, width: 686, height: 386 },
  { key: 6, width: 400, height: 300 },
];

export default function FreeSizeMasonry() {
  return (
    <Masonry
      type="free-size"
      gap={8}
      items={items}
      renderItem={() => <Image className="masonry-demo-image" src={IMAGE} fit="cover" style={{ height: '100%' }} />}
    />
  );
}
