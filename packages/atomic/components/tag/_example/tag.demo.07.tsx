import { Tag } from '../../..';

export default function TagDemo07() {
  return (
    <div className="flex flex-wrap gap-2">
      <Tag size="small">小型标签</Tag>
      <Tag>默认标签</Tag>
      <Tag size="large">大型标签</Tag>
    </div>
  );
}
