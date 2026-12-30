import { Badge } from '../../..';

export default function BadgeDemo02() {
  return (
    <div className="flex flex-wrap items-center gap-6">
      <Badge count={2}>
        <div className="size-10 rounded border border-gray-300 bg-gray-200" />
      </Badge>
      <Badge count={0} showZero>
        <div className="size-10 rounded border border-gray-300 bg-gray-200" />
      </Badge>
      <Badge count={100}>
        <div className="size-10 rounded border border-gray-300 bg-gray-200" />
      </Badge>
    </div>
  );
}
