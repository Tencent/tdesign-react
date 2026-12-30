import { DiscountIcon } from 'tdesign-icons-react';
import { Tag } from '../../..';

export default function TagDemo02() {
  return (
    <div className="flex flex-wrap gap-2">
      <Tag icon={<DiscountIcon />}>图标标签</Tag>
    </div>
  );
}
