import React from 'react';

import TDemoBlock from '../../../tdesign-mobile-react/site/mobile/components/DemoBlock';
import TDemoHeader from '../../../tdesign-mobile-react/site/mobile/components/DemoHeader';
import BaseMasonry from './base';
import CardButtonMasonry from './card-button';
import FixedWidthMasonry from './fixed-width';
import ImageMasonry from './image';
import ImageTextMasonry from './image-text';
import SingleMasonry from './single';
import StatusMasonry from './status';

import './style/index.less';

export default function MasonryDemo() {
  return (
    <div className="tdesign-mobile-demo">
      <TDemoHeader title="Masonry 瀑布流" summary="适用于图片、商品、社交媒体等展示内容的场景。" />
      <TDemoBlock title="01 组件类型" summary="默认类型" padding={true}>
        <BaseMasonry />
      </TDemoBlock>
      <TDemoBlock summary="单列类型" padding={true}>
        <SingleMasonry />
      </TDemoBlock>
      <TDemoBlock summary="宽度固定&自适应高度瀑布流" padding={true}>
        <FixedWidthMasonry />
      </TDemoBlock>
      <TDemoBlock summary="图片瀑布流" padding={true}>
        <ImageMasonry />
      </TDemoBlock>
      <TDemoBlock summary="卡片带按钮瀑布流" padding={true}>
        <CardButtonMasonry />
      </TDemoBlock>
      <TDemoBlock summary="图片带文案瀑布流" padding={true}>
        <ImageTextMasonry />
      </TDemoBlock>
      <TDemoBlock title="02 组件状态">
        <StatusMasonry />
      </TDemoBlock>
    </div>
  );
}
