import { Link } from '../../..';

export default function LinkDemo05() {
  return (
    <div className="flex flex-wrap gap-4">
      <Link theme="default">跳转链接</Link>
      <Link theme="primary">跳转链接</Link>
      <Link theme="danger">跳转链接</Link>
      <Link theme="warning">跳转链接</Link>
      <Link theme="success">跳转链接</Link>
    </div>
  );
}
