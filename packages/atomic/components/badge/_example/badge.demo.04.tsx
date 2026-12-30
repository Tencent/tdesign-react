import { Badge } from '../../..';

export default function BadgeDemo04() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <div className="mb-2 text-sm text-gray-500">默认大小</div>
        <div className="flex gap-6">
          <Badge count={2}>
            <div className="size-10 rounded border border-gray-300 bg-gray-200" />
          </Badge>
          <Badge count={99}>
            <div className="size-10 rounded border border-gray-300 bg-gray-200" />
          </Badge>
          <Badge count={999}>
            <div className="size-10 rounded border border-gray-300 bg-gray-200" />
          </Badge>
        </div>
      </div>

      <div>
        <div className="mb-2 text-sm text-gray-500">小尺寸</div>
        <div className="flex gap-6">
          <Badge count={2} size="small">
            <div className="size-10 rounded border border-gray-300 bg-gray-200" />
          </Badge>
          <Badge count={99} size="small">
            <div className="size-10 rounded border border-gray-300 bg-gray-200" />
          </Badge>
          <Badge count={999} size="small">
            <div className="size-10 rounded border border-gray-300 bg-gray-200" />
          </Badge>
        </div>
      </div>
    </div>
  );
}
