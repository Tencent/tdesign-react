import { Badge } from '../../..';

export default function BadgeDemo03() {
  return (
    <div className="flex flex-wrap gap-6">
      <Badge count={2} dot>
        <div className="size-10 rounded border border-gray-300 bg-gray-200" />
      </Badge>
      <Badge count="new">
        <div className="size-10 rounded border border-gray-300 bg-gray-200" />
      </Badge>
      <Badge count={99} color="#00A870">
        <div className="size-10 rounded border border-gray-300 bg-gray-200" />
      </Badge>
      <Badge count={100} color="#0052D9" shape="round">
        <div className="size-10 rounded border border-gray-300 bg-gray-200" />
      </Badge>
    </div>
  );
}
