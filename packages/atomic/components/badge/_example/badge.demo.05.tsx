import { Badge } from '../../..';

export default function BadgeDemo05() {
  return (
    <div className="flex flex-wrap gap-6">
      <Badge shape="circle" count={2}>
        <div className="size-10 rounded border border-gray-300 bg-gray-200" />
      </Badge>
      <Badge shape="round" count={99}>
        <div className="size-10 rounded border border-gray-300 bg-gray-200" />
      </Badge>
    </div>
  );
}
