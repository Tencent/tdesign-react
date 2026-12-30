import { UserIcon } from 'tdesign-icons-react';
import { Badge } from '../../..';

export default function BadgeDemo01() {
  return (
    <div className="flex flex-wrap items-center gap-6">
      <Badge dot count={2}>
        <div className="size-10 rounded border border-gray-300 bg-gray-200" />
      </Badge>
      <Badge dot count={99}>
        解锁新徽章
      </Badge>
      <Badge dot count={100}>
        <UserIcon className="text-6" />
      </Badge>
    </div>
  );
}
