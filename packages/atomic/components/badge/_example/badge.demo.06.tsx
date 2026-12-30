import { Badge } from '../../..';

export default function BadgeDemo06() {
  return (
    <div className="flex flex-wrap gap-6">
      <Badge count={2}>
        <div className="size-10 rounded border border-gray-300 bg-gray-200" />
      </Badge>

      <Badge count={2} offset={[10, 10]}>
        <div className="size-10 rounded border border-gray-300 bg-gray-200" />
      </Badge>

      <Badge count={2} offset={[-10, 10]}>
        <div className="size-10 rounded border border-gray-300 bg-gray-200" />
      </Badge>

      <Badge count={2} offset={[-10, -10]}>
        <div className="size-10 rounded border border-gray-300 bg-gray-200" />
      </Badge>

      <Badge count={2} offset={[10, -10]}>
        <div className="size-10 rounded border border-gray-300 bg-gray-200" />
      </Badge>
    </div>
  );
}
