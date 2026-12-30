import { JumpIcon } from 'tdesign-icons-react';
import { Link } from '../../..';

export default function LinkDemo07() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-4">
        <Link theme="default" size="small">
          跳转链接
        </Link>
        <Link theme="primary" size="small">
          跳转链接
        </Link>
        <Link theme="danger" size="small">
          跳转链接
        </Link>
        <Link theme="warning" size="small" disabled>
          跳转链接
        </Link>
        <Link theme="success" size="small" suffixIcon={<JumpIcon />}>
          跳转链接
        </Link>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <Link theme="default" size="medium">
          跳转链接
        </Link>
        <Link theme="primary" size="medium">
          跳转链接
        </Link>
        <Link theme="danger" size="medium">
          跳转链接
        </Link>
        <Link theme="warning" size="medium" disabled>
          跳转链接
        </Link>
        <Link theme="success" size="medium" suffixIcon={<JumpIcon />}>
          跳转链接
        </Link>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <Link theme="default" size="large">
          跳转链接
        </Link>
        <Link theme="primary" size="large">
          跳转链接
        </Link>
        <Link theme="danger" size="large">
          跳转链接
        </Link>
        <Link theme="warning" size="large" disabled>
          跳转链接
        </Link>
        <Link theme="success" size="large" suffixIcon={<JumpIcon />}>
          跳转链接
        </Link>
      </div>
    </div>
  );
}
