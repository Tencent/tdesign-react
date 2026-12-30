import { Tag } from '../../..';

export default function TagDemo08() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        <Tag>标签一</Tag>
        <Tag theme="primary">标签一</Tag>
      </div>
      <div className="flex flex-wrap gap-2">
        <Tag shape="round">标签一</Tag>
        <Tag shape="round" theme="primary">
          标签一
        </Tag>
      </div>
      <div className="flex flex-wrap gap-2">
        <Tag shape="mark">标签一</Tag>
        <Tag shape="mark" theme="primary">
          标签一
        </Tag>
      </div>
    </div>
  );
}
