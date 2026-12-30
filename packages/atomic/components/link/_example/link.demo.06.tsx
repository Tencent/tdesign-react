import { JumpIcon } from 'tdesign-icons-react';
import { Link } from '../../..';

export default function LinkDemo06() {
  return (
    <div className="flex flex-wrap gap-4">
      <Link theme="default" disabled>
        跳转链接
      </Link>
      <Link theme="primary" underline disabled>
        跳转链接
      </Link>
      <Link theme="danger" hover="color" disabled>
        跳转链接
      </Link>
      <Link theme="warning" hover="underline" disabled>
        跳转链接
      </Link>
      <Link theme="success" disabled suffixIcon={<JumpIcon />}>
        跳转链接
      </Link>
    </div>
  );
}
