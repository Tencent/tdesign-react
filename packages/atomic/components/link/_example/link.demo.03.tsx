import { JumpIcon, LinkIcon } from 'tdesign-icons-react';
import { Link } from '../../..';

export default function LinkDemo03() {
  return (
    <div className="flex flex-wrap gap-4">
      <Link theme="default" prefixIcon={<LinkIcon />}>
        跳转链接
      </Link>
      <Link theme="primary" underline href="https://tdesign.tencent.com/" target="_self" prefixIcon={<LinkIcon />}>
        跳转链接
      </Link>
      <Link theme="danger" hover="color" href="https://tdesign.tencent.com/" target="_blank" suffixIcon={<JumpIcon />}>
        跳转链接
      </Link>
      <Link theme="warning" suffixIcon={<JumpIcon />} disabled>
        跳转链接
      </Link>
    </div>
  );
}
