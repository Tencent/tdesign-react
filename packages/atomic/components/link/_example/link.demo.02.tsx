import { Link } from '../../..';

export default function LinkDemo02() {
  return (
    <div className="flex flex-wrap gap-4">
      <Link theme="default" underline>
        跳转链接
      </Link>
      <Link theme="primary" underline>
        跳转链接
      </Link>
      <Link theme="danger" underline>
        跳转链接
      </Link>
      <Link theme="warning" underline>
        跳转链接
      </Link>
      <Link theme="success" underline>
        跳转链接
      </Link>
    </div>
  );
}
