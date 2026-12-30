import { Divider } from '../../..';

export default function DividerDemo04() {
  return (
    <div className="space-y-2">
      <div className="rounded bg-gray-100 p-2">上方内容</div>
      <Divider size={8} />
      <div className="rounded bg-gray-100 p-2">size=8</div>
      <Divider size={24} />
      <div className="rounded bg-gray-100 p-2">size=24</div>
      <Divider size={48} />
      <div className="rounded bg-gray-100 p-2">size=48</div>
      <div className="flex items-center">
        <span>正直</span>
        <Divider layout="vertical" size={16} />
        <span>进取</span>
        <Divider layout="vertical" size={32} />
        <span>协作</span>
      </div>
    </div>
  );
}
